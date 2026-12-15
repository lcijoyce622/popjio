import { describe, expect, it } from 'vitest'
import {
  computeReviewWriteback,
  isReviewWritebackPlan,
  planSheetOps,
} from '../../../shared/rules/review-writeback'
import type {
  ReviewWritebackPlan,
  SheetRecord,
  SheetRows,
  SkippedRow,
} from '../../../shared/types/listing'

const TODAY = '2026-12-15'
const STAMP = '2026/12/15 下午 3:30:45'
const ID = 'S-20261215-153045'

function formRow(row: number, values: Record<string, string>): SheetRecord {
  return {
    row,
    values: {
      submittedAt: STAMP,
      type: '我在招生',
      subtype_course: '課程',
      categories: '美甲',
      county: '臺北市',
      excerpt: '週末美甲小班課,材料費另計',
      threads: 'nail.class',
      approved: '',
      approvedAt: '',
      rejectReason: '',
      ...values,
    },
  }
}

function state(row: number, reviewStatus: string, listedOn = ''): SheetRecord {
  return { row, values: { reviewStatus, listedOn } }
}

function rows(input: {
  pending?: SheetRecord[]
  processed?: SheetRecord[]
  pendingState?: SheetRecord[]
  processedState?: SheetRecord[]
}): SheetRows {
  return {
    main: [],
    blocklist: [],
    pending: input.pending ?? [],
    processed: input.processed ?? [],
    reviewState: { pending: input.pendingState ?? [], processed: input.processedState ?? [] },
  }
}

function compute(
  sheetRows: SheetRows,
  opts: { listed?: string[]; skipped?: SkippedRow[]; blocked?: SkippedRow[] } = {},
) {
  return computeReviewWriteback({
    rows: sheetRows,
    listedIds: new Set(opts.listed ?? []),
    skipped: opts.skipped ?? [],
    blockedRows: opts.blocked ?? [],
    today: TODAY,
  })
}

describe('computeReviewWriteback 待審清單', () => {
  it('UNIT-01 剛送出、沒勾通過 → 待審核、不搬(AC-1)', () => {
    const plan = compute(rows({ pending: [formRow(2, {})] }))
    expect(plan.entries).toEqual([
      { sheet: 'pending', id: ID, row: 2, action: 'status', status: '待審核', listedOn: null },
    ])
    expect(plan.builtOn).toBe(TODAY)
  })

  it('UNIT-01 目前狀態已經是待審核 → 不產生項目', () => {
    const plan = compute(rows({ pending: [formRow(2, {})], pendingState: [state(2, '待審核')] }))
    expect(plan.entries).toEqual([])
  })

  it('UNIT-02 勾通過且上架 → 搬到已處理、已上架、上架日期今天(AC-2)', () => {
    const plan = compute(
      rows({ pending: [formRow(2, { approved: 'TRUE', approvedAt: '2026-12-15' })] }),
      { listed: [ID] },
    )
    expect(plan.entries).toEqual([
      { sheet: 'pending', id: ID, row: 2, action: 'move', status: '已上架', listedOn: TODAY },
    ])
  })

  it('UNIT-03 填退回原因 → 搬到已處理、已退回(AC-3)', () => {
    const plan = compute(
      rows({ pending: [formRow(2, { approved: 'TRUE', rejectReason: '內容不符' })] }),
    )
    expect(plan.entries).toEqual([
      { sheet: 'pending', id: ID, row: 2, action: 'move', status: '已退回', listedOn: null },
    ])
  })

  it('UNIT-04 勾通過但被跳過 → 留下、狀態寫原因(AC-4)', () => {
    const second = formRow(3, { submittedAt: '2026/12/15 下午 4:00:00', approved: 'TRUE' })
    const plan = compute(rows({ pending: [formRow(2, { approved: 'TRUE' }), second] }), {
      skipped: [
        {
          sheet: '待審清單',
          row: 2,
          id: ID,
          reason: '開頭一小段不能有網址、電話、LINE、信箱或角括號',
        },
      ],
      blocked: [{ sheet: '待審清單', row: 3, id: 'S-20261215-160000', reason: '帳號在排除名單' }],
    })
    expect(plan.entries).toEqual([
      {
        sheet: 'pending',
        id: ID,
        row: 2,
        action: 'status',
        status: '沒上架:開頭一小段不能有網址、電話、LINE、信箱或角括號',
        listedOn: null,
      },
      {
        sheet: 'pending',
        id: 'S-20261215-160000',
        row: 3,
        action: 'status',
        status: '沒上架:帳號在排除名單',
        listedOn: null,
      },
    ])
  })

  it('UNIT-07 同一筆在兩個分頁:內容一樣刪待審清單那份、不一樣寫重複(AC-8)', () => {
    const otherStamp = '2026/12/15 下午 5:00:00'
    const plan = compute(
      rows({
        processed: [
          formRow(2, { approved: 'TRUE' }),
          formRow(3, { submittedAt: otherStamp, approved: 'TRUE' }),
        ],
        pending: [
          formRow(5, { approved: 'TRUE' }),
          formRow(6, { submittedAt: otherStamp, approved: 'TRUE', excerpt: '改了一個字的說明' }),
        ],
        processedState: [state(2, '已上架', '2026-12-08'), state(3, '已上架', '2026-12-08')],
      }),
      { listed: [ID, 'S-20261215-170000'] },
    )
    expect(plan.entries).toEqual([
      { sheet: 'pending', id: ID, row: 5, action: 'dropLeftover', status: '', listedOn: null },
      {
        sheet: 'pending',
        id: 'S-20261215-170000',
        row: 6,
        action: 'status',
        status: '沒上架:跟已處理第 3 列重複',
        listedOn: null,
      },
    ])
  })

  it('UNIT-08 時間戳記看不懂進 unidentified、空列略過(規格:錯誤)', () => {
    const plan = compute(
      rows({
        pending: [
          formRow(2, { submittedAt: '昨天' }),
          { row: 3, values: { submittedAt: '', approved: 'FALSE' } },
        ],
      }),
    )
    expect(plan.entries).toEqual([])
    expect(plan.unidentified).toEqual([
      { sheet: 'pending', row: 2, reason: '時間戳記看不懂,無法寫回' },
    ])
  })
})

describe('computeReviewWriteback 已處理', () => {
  it('UNIT-05 已上架、還在網站上 → 不產生項目(AC-5)', () => {
    const plan = compute(
      rows({
        processed: [formRow(2, { approved: 'TRUE' })],
        processedState: [state(2, '已上架', '2026-12-08')],
      }),
      { listed: [ID] },
    )
    expect(plan.entries.filter((e) => e.sheet === 'processed')).toHaveLength(0)
  })

  it('UNIT-06 取消勾選 → 已下架;已經是已下架不產生(AC-6)', () => {
    const off = compute(
      rows({ processed: [formRow(2, {})], processedState: [state(2, '已上架', '2026-12-08')] }),
    )
    expect(off.entries).toEqual([
      { sheet: 'processed', id: ID, row: 2, action: 'status', status: '已下架', listedOn: null },
    ])
    const already = compute(
      rows({ processed: [formRow(2, {})], processedState: [state(2, '已下架', '2026-12-08')] }),
    )
    expect(already.entries).toEqual([])
  })

  it('UNIT-06 填退回原因 → 已下架(需求 6)', () => {
    const plan = compute(
      rows({
        processed: [formRow(2, { approved: 'TRUE', rejectReason: '內容不符' })],
        processedState: [state(2, '已上架', '2026-12-08')],
      }),
    )
    expect(plan.entries).toEqual([
      { sheet: 'processed', id: ID, row: 2, action: 'status', status: '已下架', listedOn: null },
    ])
  })

  it('已處理裡重新勾回通過 → 已上架、上架日期今天', () => {
    const plan = compute(
      rows({
        processed: [formRow(2, { approved: 'TRUE' })],
        processedState: [state(2, '已下架', '2026-12-08')],
      }),
      { listed: [ID] },
    )
    expect(plan.entries).toEqual([
      { sheet: 'processed', id: ID, row: 2, action: 'status', status: '已上架', listedOn: TODAY },
    ])
  })

  it('已退回的留在已處理、沒上架 → 不產生項目', () => {
    const plan = compute(
      rows({
        processed: [formRow(2, { rejectReason: '內容不符' })],
        processedState: [state(2, '已退回')],
      }),
    )
    expect(plan.entries).toEqual([])
  })
})

// ---- planSheetOps ----

const PENDING_HEADER = [
  '時間戳記',
  '你要刊登什麼',
  '簡短說明',
  '通過',
  '通過日期',
  '退回原因',
  '狀態',
]
const PROCESSED_HEADER = [
  '時間戳記',
  '你要刊登什麼',
  '簡短說明',
  '通過',
  '通過日期',
  '退回原因',
  '狀態',
  '上架日期',
]

function plan(entries: ReviewWritebackPlan['entries']): ReviewWritebackPlan {
  return { builtOn: TODAY, entries, unidentified: [] }
}

const moveEntry = {
  sheet: 'pending' as const,
  id: ID,
  row: 2,
  action: 'move' as const,
  status: '已上架',
  listedOn: TODAY,
}

describe('planSheetOps', () => {
  it('UNIT-17 依 id 找列,不用打包時的列號', () => {
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        ['2026/12/15 下午 3:00:00', '我在招生', '新插的一列', 'FALSE', '', '', ''],
        [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', ''],
      ],
      processedTable: [PROCESSED_HEADER],
      plan: plan([moveEntry]),
    })
    expect(ops.deleteRows).toEqual([3])
    expect(ops.appends).toEqual([
      [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', '已上架', TODAY],
    ])
    expect(ops.notFound).toEqual([])
    expect(ops.appendApproved).toEqual(['TRUE'])
    expect(ops.processedCols).toEqual(PROCESSED_HEADER)
    expect(ops.approvedCol).toBe(3)
    expect(ops.rejectCol).toBe(5)
    expect(ops.headerCells).toEqual([])
  })

  it('UNIT-17 status 寫到目前的列', () => {
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        ['2026/12/15 下午 3:00:00', '我在招生', '新插的一列', 'FALSE', '', '', ''],
        [STAMP, '我在招生', '週末美甲小班課', 'FALSE', '', '', ''],
      ],
      processedTable: [PROCESSED_HEADER],
      plan: plan([{ ...moveEntry, action: 'status', status: '待審核', listedOn: null }]),
    })
    expect(ops.statusCells).toEqual([
      { sheet: 'pending', kind: 'status', a1: "'待審清單'!G3", value: '待審核' },
    ])
    expect(ops.deleteRows).toEqual([])
  })

  it('UNIT-18 搬列依標題對值、已處理缺的標題補在最右邊', () => {
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', ''],
      ],
      processedTable: [
        ['時間戳記', '你要刊登什麼', '通過', '通過日期', '退回原因', '狀態', '上架日期'],
      ],
      plan: plan([moveEntry]),
    })
    expect(ops.headerAdds.processed).toEqual(['簡短說明'])
    expect(ops.headerCells).toEqual([{ a1: "'已處理'!H1", value: '簡短說明' }])
    expect(ops.appends).toEqual([
      [STAMP, '我在招生', 'TRUE', '2026-12-15', '', '已上架', TODAY, '週末美甲小班課'],
    ])
  })

  it('UNIT-19 待審清單沒有狀態欄時補在最右邊', () => {
    const header = PENDING_HEADER.slice(0, 6)
    const ops = planSheetOps({
      pendingTable: [header, [STAMP, '我在招生', '週末美甲小班課', 'FALSE', '', '']],
      processedTable: [PROCESSED_HEADER],
      plan: plan([{ ...moveEntry, action: 'status', status: '待審核', listedOn: null }]),
    })
    expect(ops.headerAdds.pending).toEqual(['狀態'])
    expect(ops.headerCells).toEqual([{ a1: "'待審清單'!G1", value: '狀態' }])
    expect(ops.statusCells).toEqual([
      { sheet: 'pending', kind: 'status', a1: "'待審清單'!G2", value: '待審核' },
    ])
  })

  it('UNIT-20 已處理不存在時給建立用的標題列', () => {
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', ''],
      ],
      processedTable: null,
      plan: plan([moveEntry]),
    })
    expect(ops.createProcessed).toEqual(PROCESSED_HEADER)
    expect(ops.appends).toEqual([
      [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', '已上架', TODAY],
    ])
  })

  it('UNIT-21 同 id 多列或找不到 → notFound,不動', () => {
    const gone = { ...moveEntry, id: 'S-20261215-090000', row: 9 }
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        [STAMP, '我在招生', 'A', 'TRUE', '2026-12-15', '', ''],
        [STAMP, '我在招生', 'B', 'TRUE', '2026-12-15', '', ''],
      ],
      processedTable: [PROCESSED_HEADER],
      plan: plan([moveEntry, gone]),
    })
    expect(ops.notFound).toEqual([
      { sheet: 'pending', id: ID, row: 2, reason: '同一個時間戳記有 2 列' },
      { sheet: 'pending', id: 'S-20261215-090000', row: 9, reason: '找不到這列' },
    ])
    expect(ops.statusCells).toEqual([])
    expect(ops.appends).toEqual([])
    expect(ops.deleteRows).toEqual([])
  })

  it('ERR-03 搬到一半留下的(dropLeftover)只刪待審清單、不再加', () => {
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', ''],
      ],
      processedTable: [
        PROCESSED_HEADER,
        [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', '已上架', TODAY],
      ],
      plan: plan([{ ...moveEntry, action: 'dropLeftover', status: '', listedOn: null }]),
    })
    expect(ops.deleteRows).toEqual([2])
    expect(ops.appends).toEqual([])
  })

  it('已處理的狀態與上架日期寫到已處理那列', () => {
    const ops = planSheetOps({
      pendingTable: [PENDING_HEADER],
      processedTable: [
        PROCESSED_HEADER,
        [STAMP, '我在招生', '週末美甲小班課', 'TRUE', '2026-12-15', '', '已下架', '2026-12-08'],
      ],
      plan: plan([
        { sheet: 'processed', id: ID, row: 2, action: 'status', status: '已上架', listedOn: TODAY },
      ]),
    })
    expect(ops.statusCells).toEqual([
      { sheet: 'processed', kind: 'status', a1: "'已處理'!G2", value: '已上架' },
      { sheet: 'processed', kind: 'listedOn', a1: "'已處理'!H2", value: TODAY },
    ])
  })

  it('刪列由大到小', () => {
    const second = '2026/12/15 下午 4:00:00'
    const ops = planSheetOps({
      pendingTable: [
        PENDING_HEADER,
        [STAMP, '我在招生', 'A', 'TRUE', '2026-12-15', '', ''],
        [second, '我在招生', 'B', 'TRUE', '2026-12-15', '', ''],
      ],
      processedTable: [PROCESSED_HEADER],
      plan: plan([moveEntry, { ...moveEntry, id: 'S-20261215-160000', row: 3 }]),
    })
    expect(ops.deleteRows).toEqual([3, 2])
  })
})

describe('isReviewWritebackPlan(改動審查:讀檔先檢查格式)', () => {
  it('形狀對才算寫回清單', () => {
    expect(isReviewWritebackPlan({ builtOn: TODAY, entries: [], unidentified: [] })).toBe(true)
    expect(isReviewWritebackPlan({ builtOn: TODAY, entries: {} })).toBe(false)
    expect(isReviewWritebackPlan(null)).toBe(false)
  })
})
