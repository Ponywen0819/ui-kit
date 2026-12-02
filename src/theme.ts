import { BAR_COLORS, DEFAULT_STORAGE_KEY, type SchemeColors } from './theme-script.js'

export type Theme = 'auto' | 'light' | 'dark'

export interface ThemeOptions {
  /** localStorage 的鍵，預設 `theme`；要和 theme-init 腳本一致 */
  storageKey?: string
  /** 選了固定主題時 theme-color 的顏色，預設 BAR_COLORS */
  barColors?: SchemeColors
}

/** 頁面上的 theme-color（通常一個淺色、一個深色，各帶 media）。選了固定的主題就都改成那一色；自動就各回各的。 */
function applyBarColor(theme: Theme, colors: SchemeColors): void {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const scheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = colors[theme === 'auto' ? scheme : theme]
  }
}

/** 唯一真相是 <html data-theme>：theme-init 腳本在繪製前就依 localStorage 設好，這裡只讀 DOM。 */
export function readTheme(): Theme {
  const t = document.documentElement.dataset.theme
  return t === 'light' || t === 'dark' ? t : 'auto'
}

/** 套用並記住主題。自動＝移除 data-theme 與儲存的值（跟著系統）。 */
export function setTheme(theme: Theme, { storageKey = DEFAULT_STORAGE_KEY, barColors = BAR_COLORS }: ThemeOptions = {}): void {
  const root = document.documentElement
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme
  applyBarColor(theme, barColors)
  try {
    if (theme === 'auto') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, theme)
  } catch {
    // 無痕模式／封鎖網站資料：這次照樣套用，只是下次不會記得
  }
}
