// @vitest-environment node
// tokens.css 的語意色與 safe-area：直接讀 CSS 原始碼檢查（jsdom 不懂 light-dark()、env()，算不出實際顏色）
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = (name: string) => readFileSync(new URL(`./styles/${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const tokens = css('tokens.css')
// 第一個 :root { … } 區塊：預設（手機）值
const rootBlock = /:root\s*\{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? ''

const decl = (name: string) => new RegExp(`(?:^|[;\\s])${name}\\s*:\\s*([^;]+);`).exec(rootBlock)?.[1].trim()

/** light-dark(#淺, #深) → [淺, 深]；var(--x) 會跟著解開 */
function pair(name: string, depth = 0): [string, string] {
  const v = decl(name)
  if (!v) throw new Error(`${name} 沒有定義在 :root`)
  const alias = /^var\((--[\w-]+)\)$/.exec(v)
  if (alias && depth < 5) return pair(alias[1], depth + 1)
  const m = /^light-dark\(\s*(#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{6})\s*\)$/.exec(v)
  if (!m) throw new Error(`${name} 要寫成 light-dark(#rrggbb, #rrggbb) 或 var(--別的 token)，實際是 ${v}`)
  return [m[1], m[2]]
}

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].toSorted((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const FAMILIES = ['primary', 'success', 'warning', 'danger'] as const
const SCHEMES = [
  ['淺色', 0],
  ['深色', 1],
] as const

describe('語意色（primary／success／warning／danger）', () => {
  for (const f of FAMILIES) {
    for (const [scheme, i] of SCHEMES) {
      it(`${f}（${scheme}）：反白字、淡底上的字、卡片與頁面上的字都有 4.5:1`, () => {
        const base = pair(`--${f}`)[i]
        expect(contrast(pair(`--on-${f}`)[i], base), `--on-${f} 疊在 --${f} 上`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(base, pair(`--${f}-soft`)[i]), `--${f} 字疊在 --${f}-soft 上`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(base, pair('--card')[i]), `--${f} 字疊在 --card 上`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(base, pair('--page')[i]), `--${f} 字疊在 --page 上`).toBeGreaterThanOrEqual(4.5)
      })
    }
  }

  it('v0.1 的舊名稱都還在（升版不用改消費端）', () => {
    for (const name of ['--link', '--link-soft', '--on-link', '--ok', '--warn', '--danger', '--danger-soft']) {
      expect(() => pair(name), name).not.toThrow()
    }
  })
})

describe('safe-area', () => {
  for (const side of ['top', 'right', 'bottom', 'left']) {
    it(`--safe-${side} 是 env(safe-area-inset-${side}) 且有 0px 後備值`, () => {
      expect(decl(`--safe-${side}`)?.replace(/\s+/g, '')).toBe(`env(safe-area-inset-${side},0px)`)
    })
  }

  const rule = (file: string, selector: string) => {
    const src = css(file)
    const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // 只取頂層（不在 @media 裡）的那條規則
    const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(src)
    if (!m) throw new Error(`${file} 找不到頂層的 ${selector}`)
    return m[1]
  }

  it('標頭延伸到瀏海下面：.ui-header 上方吃 --safe-top', () => {
    expect(rule('layout.css', '.ui-header')).toContain('var(--safe-top)')
  })
  it('標頭內容與卡片內文閃開橫向的瀏海：左右 padding 加上 --safe-left／--safe-right', () => {
    for (const sel of ['.ui-header-nav', '.ui-card']) {
      const body = rule('layout.css', sel)
      expect(body, sel).toContain('var(--safe-left)')
      expect(body, sel).toContain('var(--safe-right)')
    }
  })
  it('頁面底部閃開 home indicator：.ui-page 吃 --safe-bottom', () => {
    expect(rule('layout.css', '.ui-page')).toContain('var(--safe-bottom)')
  })
  it('「跳到主要內容」出現時不被瀏海蓋住', () => {
    const body = rule('base.css', '.ui-skip-link')
    expect(body).toContain('var(--safe-top)')
    expect(body).toContain('var(--safe-left)')
  })
})
