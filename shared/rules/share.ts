export type ShareMethod = 'system' | 'copy'

// 分享方式:有系統分享而且是觸控螢幕才用系統分享,其他複製連結
// 電腦版 Chrome、Safari 也有系統分享,單上要求電腦複製連結,所以加觸控判斷
export function shareMethod(env: { canShare: boolean; coarse: boolean }): ShareMethod {
  return env.canShare && env.coarse ? 'system' : 'copy'
}
