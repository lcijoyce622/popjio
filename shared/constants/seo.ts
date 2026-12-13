import type { ListingType } from './listing'

// 站名與分享預覽圖(圖檔在 public/og.png,複製自 design/og/popjio-og.png)
export const SITE_NAME = '揪學 Popjio'
export const OG_IMAGE_PATH = '/og.png'

// 每頁的搜尋與分享描述
export const HOME_DESCRIPTION =
  '揪學每週整理 Threads 上美業的找老師、徵模特、找學生、找空間貼文,依類別和縣市找,也能免費刊登。'
export const TYPE_DESCRIPTIONS: Record<ListingType, string> = {
  course: '找美甲、美睫、紋繡、按摩等美業老師與課程,依類別和縣市篩選,每週更新。',
  model: '美業徵模特:美甲、美睫、霧眉等免費或優惠體驗,依類別和縣市找,每週更新。',
  seeking: '想學美業的學生與學徒在找老師,老師可以在這裡找到學生,每週更新。',
  space: '美業工作室、桌位分租、時租空間,依縣市和租法找,每週更新。',
}
export const ABOUT_DESCRIPTION =
  '揪學的資料怎麼來、收錄標準、不收哪些內容,以及怎麼申請下架或自己刊登。'
export const DISCLAIMER_DESCRIPTION =
  '揪學只整理公開貼文的連結,不介入交易;內容真實性、交易風險與個人資料的說明。'
export const FAVORITES_DESCRIPTION = '你在揪學收藏的刊登,存在這個瀏覽器裡。'

// sitemap 只列固定頁面:首頁、四個入口、兩個說明頁(詳情頁不收錄)
export const SITEMAP_PATHS = [
  '/',
  '/course',
  '/model',
  '/seeking',
  '/space',
  '/about',
  '/disclaimer',
] as const
