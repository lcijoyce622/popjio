import { loadListingsBuild } from '../../services/listings-build'

// 不設回應標頭:打包工具只從網頁回應讀 x-nitro-prerender;圖片網址由列表頁登記
export default defineEventHandler(async () => (await loadListingsBuild()).file)
