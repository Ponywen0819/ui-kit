/**
 * 主題的常數與「繪製前」腳本。這個檔不碰 DOM、不 import React，
 * Node（vite 外掛、建置腳本）與瀏覽器都能載入。
 */

/** localStorage 裡存主題的鍵（只存 light／dark；自動＝不存）。 */
export const DEFAULT_STORAGE_KEY = 'theme'

export interface SchemeColors {
  light: string
  dark: string
}

/** 頁面底色（styles/tokens.css 的 --page）：PWA manifest 的 background_color 可用。 */
export const PAGE_COLORS: SchemeColors = { light: '#f5f5f3', dark: '#151617' }

/** 頁首底色，和頁面同色：裝成 App 時狀態列／標題列的顏色。 */
export const BAR_COLORS: SchemeColors = PAGE_COLORS

export interface ThemeScriptOptions {
  /** localStorage 的鍵，預設 `theme`；要和 ThemeSelect／setTheme 用同一個 */
  storageKey?: string
  /** 選了固定主題時，theme-color 換成的顏色；預設 BAR_COLORS */
  barColors?: SchemeColors
}

/**
 * 在 <head> 同步執行的 classic script：第一次繪製前就把儲存的主題套到 <html data-theme>，避免先閃一下錯的顏色；
 * 選了淺色／深色時，頁面上所有 theme-color 都改成那一色（裝成 App 時狀態列才不會是一條白）。
 *
 * 一定要用外部檔（vite 外掛或 dist/theme-init.js），CSP 是 default-src 'self' 時不允許行內 <script>。
 * theme-color 的 <meta> 要放在這支腳本前面，它執行時才找得到。
 */
export function themeInitScript({ storageKey = DEFAULT_STORAGE_KEY, barColors = BAR_COLORS }: ThemeScriptOptions = {}): string {
  const toScriptLiteral = (v: string) => JSON.stringify(v).replaceAll('<', '\\u003c')
  const key = toScriptLiteral(storageKey)
  const light = toScriptLiteral(barColors.light)
  const dark = toScriptLiteral(barColors.dark)
  return `(function () {
  try {
    var t = localStorage.getItem(${key});
    if (t !== 'light' && t !== 'dark') return;
    document.documentElement.dataset.theme = t;
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', t === 'dark' ? ${dark} : ${light});
  } catch (e) {}
})();
`
}
