/*
 * CSS 的 @media 不能用變數，所以斷點值寫死在 styles/*.css；
 * 這裡是 JS 端的同一組值（供 matchMedia 使用）。改一邊要改另一邊，src/breakpoints.test.ts 會檢查。
 */
export const BREAKPOINTS = { tablet: 768, desktop: 1024, reader: 1100 } as const

export type Breakpoint = keyof typeof BREAKPOINTS

export function mediaUp(bp: Breakpoint | number): string {
  const px = typeof bp === 'number' ? bp : BREAKPOINTS[bp]
  return `(min-width: ${px}px)`
}
