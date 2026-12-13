// 離站提醒一天一次:今天還沒確認過就要提醒
export function needsLeaveConfirm(lastConfirmedOn: string | null, today: string): boolean {
  return lastConfirmedOn !== today
}
