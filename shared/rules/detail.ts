import type { Listing } from '../types/listing'
import { describeListing, type CardBadge } from './listing-card'

export interface DetailText {
  badges: CardBadge[]
  infoTags: string[]
  ago: string
  fee: string | null
  isSelf: boolean
  account: string | null
}

// 詳情頁卡片上方的標籤與費用;元件只負責排版。標籤、地區、收錄天數、來源判斷沿用卡片的算法
// badges:新、類型、補習班／學校、類別;infoTags:地區、來源;ago:幾天前收錄(卡片右下角小字);費用有寫才有值,單獨顯示
export function describeDetail(listing: Listing, today: string): DetailText {
  const card = describeListing(listing, today)
  return {
    badges: card.badges,
    infoTags: [card.place, card.isSelf ? '自助刊登' : '整理自 Threads'],
    ago: card.ago,
    fee: listing.fee,
    isSelf: card.isSelf,
    account: listing.threads ?? listing.ig,
  }
}
