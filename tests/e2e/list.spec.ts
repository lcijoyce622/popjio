import { expect, test, type Page } from './helpers/test'
import { mockThreads } from './helpers/threads'

// 範例資料的組成見 .git/task/T-003/brief.md「範例資料」;卡片是 article.post,裡面的連結指到 /p/<id>
const cards = (page: Page) => page.locator('article.post')

async function cardIds(page: Page): Promise<string[]> {
  return cards(page)
    .locator('a[href^="/p/"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')!.replace('/p/', '')))
}

function decodedUrl(page: Page): string {
  const url = new URL(page.url())
  return decodeURIComponent(url.pathname + url.search)
}

const catButton = (page: Page, name: string) =>
  page.locator('.filters').getByRole('button', { name, exact: true })

const countySelect = (page: Page) => page.getByRole('combobox', { name: '縣市' })

async function scrollToBottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
}

test.describe('ACT-01 篩類別與縣市(AC-2)', () => {
  test('美甲 + 美睫 + 臺中市', async ({ page }) => {
    await page.goto('/course')
    await catButton(page, '美甲').click()
    await catButton(page, '美睫').click()
    await countySelect(page).selectOption('taichung')
    await expect
      .poll(() => cardIds(page).then((ids) => ids.sort()))
      .toEqual(['LIST002', 'LIST022', 'LIST030'])
    await expect.poll(() => decodedUrl(page)).toBe('/course?cat=nail,lash&county=taichung')
  })
})

test.describe('ACT-02 網址直接打開同樣結果(AC-3)', () => {
  test('新的瀏覽器環境', async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto('/course?cat=nail,lash&county=taichung')
    await expect
      .poll(() => cardIds(page).then((ids) => ids.sort()))
      .toEqual(['LIST002', 'LIST022', 'LIST030'])
    await expect(catButton(page, '美甲')).toHaveAttribute('aria-pressed', 'true')
    await expect(catButton(page, '美睫')).toHaveAttribute('aria-pressed', 'true')
    await expect(countySelect(page)).toHaveValue('taichung')
    await context.close()
  })
})

test.describe('ACT-03 換入口保留共同條件(AC-4)', () => {
  test('點頁首徵模特', async ({ page }) => {
    await page.goto('/course?cat=nail,lash&county=taichung&q=範例&new=1')
    await page
      .getByRole('navigation', { name: '四個入口' })
      .getByRole('link', { name: '徵模特' })
      .click()
    await expect
      .poll(() => decodedUrl(page))
      .toBe('/model?cat=nail,lash&county=taichung&q=範例&new=1')
    await expect(catButton(page, '美甲')).toHaveAttribute('aria-pressed', 'true')
    await expect(catButton(page, '美睫')).toHaveAttribute('aria-pressed', 'true')
    await expect(countySelect(page)).toHaveValue('taichung')
  })
})

test.describe('ACT-04 找空間的細項(AC-5)', () => {
  test('點時租', async ({ page }) => {
    await page.goto('/space')
    await page
      .getByRole('group', { name: '細項' })
      .getByRole('button', { name: '時租', exact: true })
      .click()
    await expect.poll(() => cardIds(page)).toEqual(['SAMPLE04'])
    await expect.poll(() => decodedUrl(page)).toBe('/space?sub=hourly')

    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await expect(page.getByRole('group', { name: '細項' })).toHaveCount(0)
  })
})

test.describe('ACT-05 關鍵字搜尋(AC-6)', () => {
  test('證照', async ({ page }) => {
    await page.goto('/course')
    await page.getByRole('searchbox', { name: '搜尋關鍵字' }).fill('證照')
    await expect
      .poll(() => cardIds(page).then((ids) => ids.sort()))
      .toEqual(['LIST007', 'LIST021', 'LIST035'])
    await expect.poll(() => decodedUrl(page)).toBe('/course?q=證照')
  })
})

test.describe('ACT-06 沒結果與清除篩選(AC-7)', () => {
  test('/seeking?cat=nail', async ({ page }) => {
    await page.goto('/seeking?cat=nail')
    await expect(page.getByText('這個條件目前沒有刊登', { exact: true })).toBeVisible()
    await page.locator('.state-empty').getByRole('button', { name: '清除篩選' }).click()
    await expect(page).toHaveURL(/\/seeking$/)
    await expect.poll(() => cardIds(page)).toContain('SAMPLE03')
  })
})

test.describe('ACT-07 一次 20 則、滑到底再 20 則(AC-9)', () => {
  test('20 → 40 → 51', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page)).toHaveCount(20)
    await scrollToBottom(page)
    await expect(cards(page)).toHaveCount(40)
    await scrollToBottom(page)
    await expect(cards(page)).toHaveCount(51)
  })
})

test.describe('ACT-08 返回停在原本位置(AC-10)', () => {
  // 從詳情頁返回時,第 30 張要還在畫面上
  async function backToSameSpot(page: Page) {
    await page.goto('/course')
    await expect(cards(page)).toHaveCount(20)
    await scrollToBottom(page)
    await expect(cards(page)).toHaveCount(40)
    const target = cards(page).nth(29)
    await target.scrollIntoViewIfNeeded()
    await target.locator('a').click()
    await expect(page).toHaveURL(/\/p\//)
    await page.goBack()
    await expect(page).toHaveURL(/\/course$/)
    await expect(cards(page)).toHaveCount(40)
    await expect(cards(page).nth(29)).toBeInViewport()
  }

  test.beforeEach(async ({ page }) => {
    await mockThreads(page)
  })

  test('點第 30 張再上一頁', async ({ page }) => {
    await backToSameSpot(page)
  })

  test('CPU 調慢 4 倍,點第 30 張再上一頁', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await backToSameSpot(page)
  })
})

test.describe('ACT-09 只看本週新增(需求 2)', () => {
  test('7 天內 8 則', async ({ page }) => {
    await page.goto('/course')
    await page.locator('.filters').getByRole('button', { name: '只看本週新增' }).click()
    await expect
      .poll(() => cardIds(page).then((ids) => ids.sort()))
      .toEqual([
        'LIST001',
        'LIST002',
        'LIST003',
        'LIST004',
        'LIST005',
        'LIST006',
        'LIST007',
        'SAMPLE01',
      ])
    await expect.poll(() => new URL(page.url()).searchParams.get('new')).toBe('1')
  })
})

test.describe('ACT-10 鍵盤操作篩選(規格:體驗)', () => {
  test('Tab 到美甲按 Space', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page)).toHaveCount(20)
    const nail = catButton(page, '美甲')
    await page.getByRole('searchbox', { name: '搜尋關鍵字' }).focus()
    for (let i = 0; i < 20; i++) {
      if (await nail.evaluate((el) => el === document.activeElement)) break
      await page.keyboard.press('Tab')
    }
    await expect(nail).toBeFocused()
    await page.keyboard.press('Space')
    await expect(nail).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => cards(page).count()).toBeLessThan(20)
  })
})

test.describe('ACT-11 頁首目前入口(需求 2)', () => {
  test('/course?cat=nail', async ({ page }) => {
    await page.goto('/course?cat=nail')
    const nav = page.getByRole('navigation', { name: '四個入口' })
    await expect(nav.getByRole('link', { name: '找老師' })).toHaveAttribute('aria-current', 'page')
    for (const name of ['徵模特', '找學生', '找空間']) {
      await expect(nav.getByRole('link', { name })).not.toHaveAttribute('aria-current', /.*/)
    }
  })
})

test.describe('ACT-12 關鍵字可以打空白(AC-6)', () => {
  test('美甲 證照', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    const box = page.getByRole('searchbox', { name: '搜尋關鍵字' })
    await box.pressSequentially('美甲 證照')
    await expect(box).toHaveValue('美甲 證照')
    await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('美甲 證照')
  })
})

test.describe('ERR-01 網址參數亂填(AC-12)', () => {
  test('只套用合法的值', async ({ page }) => {
    let dialogs = 0
    page.on('dialog', async (d) => {
      dialogs++
      await d.dismiss()
    })
    await page.goto('/course?cat=<script>,nail&county=mars&sub=hourly&new=yes')
    await expect(catButton(page, '美甲')).toHaveAttribute('aria-pressed', 'true')
    await expect(countySelect(page)).toHaveValue('')
    await expect(page.getByRole('group', { name: '細項' })).toHaveCount(0)
    await expect(
      page.locator('.filters').getByRole('button', { name: '只看本週新增' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(dialogs).toBe(0)
  })
})

test.describe('ERR-04 入口網址不存在(規格:錯誤)', () => {
  test('站內換頁到 /abc', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await page.evaluate(() => {
      const app = (
        document.querySelector('#__nuxt') as HTMLElement & {
          __vue_app__: { config: { globalProperties: { $router: { push: (p: string) => void } } } }
        }
      ).__vue_app__
      app.config.globalProperties.$router.push('/abc')
    })
    await expect(page.getByText('找不到這個頁面', { exact: true })).toBeVisible()
  })
})

test.describe('ERR-06 換入口時資料下載失敗(AC-13)', () => {
  test('點頁首徵模特', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await page.route('**/model/_payload.json*', (route) => route.abort())
    await page.route('**/data/listings.json', (route) => route.abort())
    await page
      .getByRole('navigation', { name: '四個入口' })
      .getByRole('link', { name: '徵模特' })
      .click()
    await expect(page.locator('svg.psad')).toBeVisible()
    await expect(page.getByText('資料暫時讀不到', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '重新整理' })).toBeVisible()
    await expect(page.getByText(/共 \d+ 則/)).toHaveCount(0)
  })
})

test.describe('UI-04 卡片欄位(AC-11)', () => {
  test('LIST001、LIST010、LIST004、LIST020', async ({ page }) => {
    await page.goto('/course')
    await scrollToBottom(page)
    await expect(cards(page)).toHaveCount(40)
    const card = (id: string) => cards(page).filter({ has: page.locator(`a[href="/p/${id}"]`) })
    for (const text of ['新', '課程', '美甲', '臺北市']) {
      await expect(card('LIST001')).toContainText(text)
    }
    await expect(card('LIST001')).not.toContainText('收錄')
    await expect(card('LIST010')).toContainText('補習班／學校')
    await expect(card('LIST004')).toContainText('地區未提')
    await expect(card('LIST020').locator('.badge.new')).toHaveCount(0)
    // 帳號在左下、發文日(年/月/日)在右下
    const foot = card('LIST001').locator('.foot')
    // E2E-19(T-017):帳號前面有官方標誌,不帶 @
    await expect(foot.locator('.account')).toHaveText('sample.list001')
    await expect(foot.locator('.account svg.brand')).toHaveCount(1)
    await expect(foot.locator('.posted')).toHaveText(/^\d{4}\/\d{2}\/\d{2}$/)
    const box = async (sel: string) =>
      card('LIST001')
        .locator(sel)
        .evaluate((el) => {
          const r = el.getBoundingClientRect()
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
        })
    const [place, snip, footBox, posted, heart] = await Promise.all([
      box('.meta'),
      box('.snip'),
      box('.foot'),
      box('.posted'),
      box('.card-fav'),
    ])
    // 地區那行在最上面,帳號與發文日在說明下面
    expect(place.top).toBeLessThan(snip.top)
    expect(footBox.top).toBeGreaterThanOrEqual(snip.bottom)
    // 發文日靠右:右緣貼齊那行右緣
    expect(Math.abs(footBox.right - posted.right)).toBeLessThan(2)
    // 愛心在右上:跟地區那行同高
    expect(Math.abs((heart.top + heart.bottom) / 2 - (place.top + place.bottom) / 2)).toBeLessThan(
      2,
    )
  })
})

test.describe('UI-05 開頭一小段最多三行(規格:顯示)', () => {
  test('LIST049 寬 375', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/course?q=長說明')
    // 等篩選套上(打包出的畫面先列全部,掛上後才換成符合的 1 則)
    await expect(cards(page)).toHaveCount(1)
    const snip = cards(page).first().locator('.snip')
    await expect(snip).toBeVisible()
    const m = await snip.evaluate((el) => ({
      client: el.clientHeight,
      scroll: el.scrollHeight,
      line: parseFloat(getComputedStyle(el).lineHeight),
    }))
    expect(m.client).toBeLessThanOrEqual(3 * m.line + 1)
    expect(m.scroll).toBeGreaterThan(m.client)
  })
})

test.describe('UI-06 文字只當純文字(規格:安全)', () => {
  test('LIST048 顯示字面 &amp;', async ({ page }) => {
    await page.goto('/course?q=材料')
    // 等篩選套上(打包出的畫面先列全部,掛上後才換成符合的)
    const snip = cards(page).first().locator('.snip')
    await expect(snip).toContainText('&amp;')
  })
})

test.describe('STATE-03 「新」用畫面打開那天算(規格:顯示)', () => {
  test('打包後 7 天打開,當天收錄的不再是新', async ({ page, request }) => {
    const { builtAt } = (await (await request.get('/data/listings.json')).json()) as {
      builtAt: string
    }
    await page.clock.setFixedTime(new Date(Date.parse(builtAt) + 7 * 24 * 3600 * 1000))
    await page.goto('/course')
    const card = cards(page).filter({ has: page.locator('a[href="/p/LIST001"]') })
    await expect(card).toBeVisible()
    await expect(card.locator('.badge.new')).toHaveCount(0)
  })
})

test.describe('UI-13 卡片與篩選標籤滑過效果(使用者要求)', () => {
  test('滑過卡片上浮、滑過標籤變白', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/course')
    const card = cards(page).first()
    await card.hover()
    await expect
      .poll(() => card.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42))
      .toBe(-2)
    await expect
      .poll(() => card.evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe('rgb(255, 255, 255)')
    const chip = page.getByRole('group', { name: '類別' }).getByRole('button', { name: '美甲' })
    await chip.hover()
    await expect
      .poll(() => chip.evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe('rgb(255, 255, 255)')
  })
})

test.describe('UI-15 往下滑黏一條目前條件(使用者要求)', () => {
  test('寬 375 開 /course?cat=lash&county=taichung', async ({ page }) => {
    // 這個條件只有 2 則,頁面總高約 834px,捲不到 1600;畫面高度改 400,才捲得過篩選區
    await page.setViewportSize({ width: 375, height: 400 })
    await page.goto('/course?cat=lash&county=taichung')
    await expect(cards(page).first()).toBeVisible()
    const bar = page.getByRole('region', { name: '目前條件' })
    await expect(bar).toBeHidden()
    await scrollToBottom(page)
    await expect(bar).toBeVisible()
    for (const text of ['找老師', '美睫', '臺中市']) await expect(bar).toContainText(text)
    await bar.getByRole('button', { name: '改條件' }).click()
    await expect(page.getByRole('searchbox', { name: '搜尋關鍵字' })).toBeInViewport()
    await expect(bar).toBeHidden()
  })
})

test.describe('UI-17 卡片鍵盤焦點框(使用者要求)', () => {
  test('寬 1280 焦點框畫在整張卡片外', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await cards(page).first().locator('a').focus()
    const outline = await cards(page)
      .first()
      .evaluate((el) => ({
        style: getComputedStyle(el).outlineStyle,
        width: getComputedStyle(el).outlineWidth,
      }))
    expect(outline).toEqual({ style: 'solid', width: '3px' })
  })
})

test.describe('UI-20 找學生細項顯示名詞', () => {
  test('SAMPLE03 卡片顯示學生,不顯示想找老師', async ({ page }) => {
    await page.goto('/seeking')
    const card = cards(page).filter({ has: page.locator('a[href="/p/SAMPLE03"]') })
    await expect(card).toContainText('學生')
    await expect(card).not.toContainText('想找老師')
  })
})

test.describe('UI-21 選了類別時卡片圖示與標籤以選的類別為先(使用者要求)', () => {
  test('/course?cat=makeup', async ({ page }) => {
    await page.goto('/course?cat=makeup')
    await expect(cards(page)).not.toHaveCount(0)
    // LIST007 資料是「美容護膚、彩妝新秘」,選彩妝新秘時要排第一
    const firsts = await cards(page).evaluateAll((els) =>
      els.map((el) => el.querySelector('.badge.cat')?.textContent?.trim()),
    )
    expect(new Set(firsts)).toEqual(new Set(['彩妝新秘']))
    await expect(
      page
        .locator('article.post', { has: page.locator('a[href="/p/LIST007"]') })
        .locator('.badge.cat'),
    ).toHaveText(['彩妝新秘', '美容護膚'])
  })
})

test.describe('REG-04 手機篩選列只能左右滑、捲軸是 4px 細條(T-004 使用者回報)', () => {
  test('375 寬的 /space', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/space')
    const rows = page.locator('.filters .row')
    await expect(rows.first()).toBeVisible()
    const metrics = await rows.evaluateAll((els) =>
      els.map((el) => {
        const style = getComputedStyle(el)
        return {
          vertical: el.scrollHeight - el.clientHeight,
          overflowY: style.overflowY,
          scrollbar: style.scrollbarWidth,
          padTop: style.paddingTop,
        }
      }),
    )
    for (const m of metrics) {
      expect(m.vertical).toBe(0)
      expect(m.overflowY).toBe('hidden')
      expect(m.scrollbar).toBe('auto')
      expect(m.padTop).toBe('4px')
    }
    // 自動測試的瀏覽器不畫捲軸,量不到實際高度;改查全站樣式表裡的捲軸規則
    const rule = await page.evaluate(() => {
      for (const sheet of [...document.styleSheets]) {
        for (const r of [...sheet.cssRules]) {
          if (r instanceof CSSStyleRule && r.selectorText === '::-webkit-scrollbar') {
            return { height: r.style.height, width: r.style.width }
          }
        }
      }
      return null
    })
    expect(rule).toEqual({ height: '4px', width: '4px' })
  })
})

test.describe('REG-05 手機頁首入口列不顯示捲軸(T-004 使用者決定)', () => {
  test('375 寬的 /course', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/course')
    const entries = page.locator('header .entries')
    await expect(entries).toBeVisible()
    expect(await entries.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('none')
  })
})

test.describe('ACT-13 電腦上滑鼠滾輪讓篩選列左右捲(T-004 使用者要求)', () => {
  test('600 寬的 /course 類別列', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 900 })
    await page.goto('/course')
    const row = page.locator('.filters .row[aria-label="類別"]')
    await expect(row).toBeVisible()
    const box = (await row.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 200)
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    // 捲到最右邊後,滾輪交回整頁往下捲
    await row.evaluate((el) => (el.scrollLeft = el.scrollWidth))
    await page.mouse.wheel(0, 200)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  })
})

test.describe('ACT-14 電腦上按住拖曳篩選列、放開不算點選(T-004 使用者要求)', () => {
  test('600 寬的 /course 類別列', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 900 })
    await page.goto('/course')
    const row = page.locator('.filters .row[aria-label="類別"]')
    await expect(row).toBeVisible()
    const box = (await row.boundingBox())!
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width - 40, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width - 200, y, { steps: 8 })
    await page.mouse.up()
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100)
    await expect(page).toHaveURL(/\/course$/)
    await expect(row.locator('.chip[aria-pressed="true"]')).toHaveCount(0)
    // 沒拖曳的單純點一下照樣選得到
    await row.locator('.chip').first().click()
    await expect(page).toHaveURL(/cat=/)
  })
})
