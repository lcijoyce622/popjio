import { CATEGORIES } from '../constants/listing'
import type { Listing } from '../types/listing'
import { daysBetween } from './date'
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
  isSelf: boolean
}

// 卡片要顯示的文字;元件只負責排版
export function describeListing(listing: Listing, today: string): CardText {
  const badges: CardBadge[] = []
  if (isNew(listing.listedAt, today)) badges.push({ text: '新', kind: 'new' })

  const typeText = subtypeLabel(listing.subtype) || typeLabel(listing.type)
  badges.push({ text: typeText, kind: 'type' })

  if (listing.isOrg) badges.push({ text: '補習班／學校', kind: 'org' })
  for (const code of listing.categories) {
    const label = CATEGORIES.find((c) => c.code === code)?.label
    if (label) badges.push({ text: label, kind: 'category' })
  }

  const county = countyLabel(listing.county)
  const place = county ? county + (listing.district ?? '') : '地區未提'

  const days = daysBetween(listing.listedAt, today)
  const ago = days <= 0 ? '今天收錄' : `${days} 天前收錄`

  return { badges, place, ago, isSelf: listing.source === 'self' }
}
