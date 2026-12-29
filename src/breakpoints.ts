export const BREAKPOINTS = { tablet: 768, desktop: 1024, reader: 1100 } as const

export type Breakpoint = keyof typeof BREAKPOINTS

export function mediaUp(bp: Breakpoint | number): string {
  const px = typeof bp === 'number' ? bp : BREAKPOINTS[bp]
  return `(min-width: ${px}px)`
}
