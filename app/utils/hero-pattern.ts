// 首頁大圖背景:類別圖示散落的磁磚,重複鋪滿(使用者選 B,2026-12-15)
// 每個圖示的位置與角度:[左, 上, 旋轉角度];磁磚 260x260,圖示 28x28
const TILE = 260
const ICON = 28
const SLOTS: readonly [number, number, number][] = [
  [20, 24, -12],
  [120, 10, 10],
  [200, 70, -6],
  [60, 110, 14],
  [160, 150, -10],
  [10, 190, 6],
  [110, 215, -14],
]

// 傳入每個圖示的線條路徑,回傳可以直接放進 background-image 的 url(...)
export function heroPatternUrl(icons: readonly (readonly string[])[]): string {
  const groups = SLOTS.map(([x, y, deg], i) => {
    const paths = (icons[i % icons.length] ?? []).map((d) => `<path d='${d}'/>`).join('')
    return (
      `<g transform='translate(${x} ${y}) rotate(${deg} ${ICON / 2} ${ICON / 2})'>` +
      `<svg width='${ICON}' height='${ICON}' viewBox='0 0 24 24'>${paths}</svg></g>`
    )
  }).join('')
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${TILE}' height='${TILE}' fill='none' ` +
    `stroke='white' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' opacity='0.85'>` +
    `${groups}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
