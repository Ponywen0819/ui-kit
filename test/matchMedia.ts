import { onTestFinished, vi } from 'vitest'

type ChangeListener = (event: MediaQueryListEvent) => void

/** 可控制的 matchMedia：`set(true)` 會切換所有 query 並觸發 change 監聽。 */
export function stubMatchMedia(initial: boolean, matchingQueryPart = '') {
  let matches = initial
  const listeners = new Set<ChangeListener>()
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return matches && query.includes(matchingQueryPart)
      },
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (_: string, listener: ChangeListener) => listeners.add(listener),
      removeEventListener: (_: string, listener: ChangeListener) => listeners.delete(listener),
      dispatchEvent: () => false,
    })),
  )
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  return {
    listeners,
    set(next: boolean) {
      matches = next
      listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent))
    },
  }
}
