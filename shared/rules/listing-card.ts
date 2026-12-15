import { CATEGORIES, type CategoryCode } from '../constants/listing'
import type { Listing } from '../types/listing'
import { daysBetween, formatPostedOn } from './date'
import { isNew } from './filter'
import { countyLabel, subtypeLabel, typeLabel } from './labels'

export interface CardBadge {
  text: string
  kind: 'new' | 'type' | 'org' | 'category'
}

export interface CardText {
  badges: CardBadge[]
  place: string
  ago: string
  // 發文日,年/月/日:整理的貼文 = 收錄日(匯入時就是發文日期);自助刊登 = 送出表單那天
  postedOn: string
  // 發文帳號:先用 Threads 帳號,沒有再用 IG 帳號
  account: string | null
  isSelf: boolean
  mainCategory: CategoryCode | null
}

// 有選類別時,這則有的選取類別排前面,其他照原順序
function orderCategories(
  categories: readonly CategoryCode[],
  focus: readonly CategoryCode[],
): CategoryCode[] {
  const picked = categories.filter((c) => focus.includes(c))
  return [...picked, ...categories.filter((c) => !focus.includes(c))]
}

// 卡片要顯示的文字;元件只負責排版。focus 是列表頁目前選的類別(首頁不傳)
export function describeListing(
  listing: Listing,
  today: string,
  focus: readonly CategoryCode[] = [],
): CardText {
  const categories = orderCategories(listing.categories, focus)
  const badges: CardBadge[] = []
  if (isNew(listing.listedAt, today)) badges.push({ text: '新', kind: 'new' })

  const typeText = subtypeLabel(listing.subtype) || typeLabel(listing.type)
  badges.push({ text: typeText, kind: 'type' })

  if (listing.isOrg) badges.push({ text: '補習班／學校', kind: 'org' })
  for (const code of categories) {
    const label = CATEGORIES.find((c) => c.code === code)?.label
    if (label) badges.push({ text: label, kind: 'category' })
  }

  const county = countyLabel(listing.county)
  const place = county ? county + (listing.district ?? '') : '地區未提'

  const days = daysBetween(listing.listedAt, today)
  const ago = days <= 0 ? '今天收錄' : `${days} 天前收錄`

  return {
    badges,
    place,
    ago,
    postedOn: formatPostedOn(listing.postedOn),
    account: listing.threads ?? listing.ig,
    isSelf: listing.source === 'self',
    mainCategory: categories[0] ?? null,
  }
}
