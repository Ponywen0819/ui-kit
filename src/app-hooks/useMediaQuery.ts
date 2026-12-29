import { useEffect, useState } from 'react'

const supportsMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

export function matchesMedia(query: string): boolean {
  return supportsMatchMedia() && window.matchMedia(query).matches
}

export function useMediaQuery(query: string): boolean {
  const [value, setValue] = useState(() => matchesMedia(query))
  useEffect(() => {
    if (!supportsMatchMedia()) return
    const mql = window.matchMedia(query)
    const onChange = (e: MediaQueryListEvent) => setValue(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return value
}
