export const BREAKPOINTS = { tablet: 768, desktop: 1100 } as const

// 滑鼠按住橫向捲動列移動超過這個距離才算拖曳;沒超過就是一般的點擊
export const DRAG_SCROLL_THRESHOLD_PX = 5

// 底部提示條顯示多久(毫秒)
export const TOAST_MS = 2000

// 「看過」最多記幾則,超過丟掉最舊的;單上沒寫上限,工程決定(T-005)
export const SEEN_LIMIT = 500
