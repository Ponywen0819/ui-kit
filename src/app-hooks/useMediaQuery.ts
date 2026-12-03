import { useEffect, useState } from 'react'

/** 單次讀取 media query（給 callback 用，沒有 window.matchMedia 時回傳 false）。 */
export function matchesMedia(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(query).matches
    : false
}

/** 訂閱 CSS media query，條件變化時自動更新。 */
export function useMediaQuery(query: string): boolean {
  const [value, setValue] = useState(() => matchesMedia(query))
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mql = window.matchMedia(query)
    const onChange = (e: MediaQueryListEvent) => setValue(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return value
}
