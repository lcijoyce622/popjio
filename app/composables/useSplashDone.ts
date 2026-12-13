// 進站全畫面動畫結束了沒(app/components/common/Splash.vue 設成 true);頁首 logo 等它結束才頂球。
// 預先產生的頁面一律從 false 開始,畫面接上互動後才會變
export function useSplashDone() {
  return useState('splash-done', () => false)
}
