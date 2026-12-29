import { BAR_COLORS, DEFAULT_STORAGE_KEY, type SchemeColors } from './theme-script.js'

export type Theme = 'auto' | 'light' | 'dark'

export interface ThemeOptions {
  storageKey?: string
  barColors?: SchemeColors
}

function applyBarColor(theme: Theme, colors: SchemeColors): void {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const scheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = colors[theme === 'auto' ? scheme : theme]
  }
}

export function readTheme(): Theme {
  const t = document.documentElement.dataset.theme
  return t === 'light' || t === 'dark' ? t : 'auto'
}

export function setTheme(theme: Theme, { storageKey = DEFAULT_STORAGE_KEY, barColors = BAR_COLORS }: ThemeOptions = {}): void {
  const root = document.documentElement
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme
  applyBarColor(theme, barColors)
  try {
    if (theme === 'auto') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, theme)
  } catch {
  }
}
