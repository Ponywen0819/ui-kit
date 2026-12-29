export const DEFAULT_STORAGE_KEY = 'theme'

export interface SchemeColors {
  light: string
  dark: string
}

export const PAGE_COLORS: SchemeColors = { light: '#f5f5f3', dark: '#151617' }

export const BAR_COLORS: SchemeColors = PAGE_COLORS

export interface ThemeScriptOptions {
  storageKey?: string
  barColors?: SchemeColors
}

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
