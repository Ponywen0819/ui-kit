// @vitest-environment node
// v0.4 的 CSS：jsdom 不套樣式，直接讀原始碼確認規則存在
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = (name: string) => readFileSync(new URL(`./styles/${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** 找出「選擇器包含 selector」的所有規則內容，合併成一段字串 */
function rulesFor(source: string, selector: string): string {
  const out: string[] = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  for (let m = re.exec(source); m; m = re.exec(source)) {
    if (m[1].split(',').some((s) => s.trim().includes(selector))) out.push(m[2])
  }
  return out.join('\n')
}

const controls = css('controls.css')
const app = css('app.css')
const overlays = css('overlays.css')
const all = ['tokens.css', 'base.css', 'layout.css', 'controls.css', 'lists.css', 'overlays.css', 'app.css'].map(css).join('\n')

describe('表單控制項樣式', () => {
  it('textarea.ui-input：可垂直拉伸、行高與最小高度', () => {
    const r = rulesFor(controls, 'textarea.ui-input')
    expect(r).toMatch(/resize\s*:\s*vertical/)
    expect(r).toMatch(/min-height\s*:/)
    expect(r).toMatch(/line-height\s*:/)
  })

  it('日期／時間輸入：關掉 iOS 原生外觀、文字靠左、和其他欄位同高', () => {
    const r = rulesFor(controls, ".ui-input[type='date']")
    expect(r).toMatch(/-webkit-appearance\s*:\s*none/)
    expect(r).toMatch(/appearance\s*:\s*none/)
    expect(r).toMatch(/min-height\s*:/)
    expect(rulesFor(controls, ".ui-input[type='time']")).not.toBe('')
    expect(rulesFor(controls, ".ui-input[type='datetime-local']")).not.toBe('')
    expect(rulesFor(controls, '::-webkit-date-and-time-value')).toMatch(/text-align\s*:\s*(left|start)/)
  })

  it('Field 後綴：控制項與單位排在同一列', () => {
    expect(rulesFor(controls, '.ui-field-control')).toMatch(/display\s*:\s*(flex|grid)/)
    expect(rulesFor(controls, '.ui-field-suffix')).toMatch(/color\s*:/)
  })

  it('ChipSelect 有樣式（含選取與提示點）', () => {
    expect(rulesFor(all, '.ui-chip-select')).not.toBe('')
    expect(rulesFor(all, '.ui-chip')).not.toBe('')
    expect(rulesFor(all, ".ui-chip[aria-pressed='true']")).toMatch(/background|color/)
    expect(rulesFor(all, '.ui-chip-dot')).not.toBe('')
  })
})

describe('App 外框樣式', () => {
  it('有 onRefresh 的內容區關掉原生回彈', () => {
    expect(rulesFor(app, '.ui-app-content-refresh')).toMatch(/overscroll-behavior(-y)?\s*:\s*none/)
  })

  it('TabBarAction、SideNav、MenuButton 有樣式', () => {
    expect(rulesFor(all, '.ui-tab-action')).not.toBe('')
    expect(rulesFor(all, '.ui-tab-action-circle')).toMatch(/border-radius/)
    expect(rulesFor(all, '.ui-sidenav')).not.toBe('')
    expect(rulesFor(all, ".ui-sidenav-link[aria-current='page']")).not.toBe('')
    expect(rulesFor(all, '.ui-menu')).toMatch(/position\s*:\s*absolute/)
    expect(rulesFor(all, '.ui-menu-item')).not.toBe('')
  })
})

describe('Sheet 退場動畫', () => {
  it('sheet 往下滑出、dialog 淡出，背景也淡出', () => {
    expect(rulesFor(overlays, ".ui-sheet[data-state='closing']")).toMatch(/animation\s*:/)
    expect(rulesFor(overlays, ".ui-dialog[data-state='closing']")).toMatch(/animation\s*:/)
    expect(rulesFor(overlays, "[data-state='closing'] .ui-backdrop")).toMatch(/animation\s*:|opacity/)
    expect(overlays).toMatch(/@keyframes\s+ui-sheet-down/)
  })

  it('減少動態效果時退場也不播動畫', () => {
    const reduced = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/.exec(overlays)?.[1] ?? ''
    expect(reduced).toContain("[data-state='closing']")
  })
})

describe('動畫', () => {
  it('背景遮罩淡入、按鈕有按壓回饋，減少動態效果時都關掉', () => {
    const reduced = (src: string) => /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/.exec(src)?.[1] ?? ''
    expect(overlays).toMatch(/\.ui-backdrop\s*\{[^}]*animation\s*:\s*ui-fade-in/)
    expect(reduced(overlays)).toMatch(/^\s*\.ui-backdrop,/m)
    expect(rulesFor(controls, '.ui-btn:active')).toMatch(/scale/)
    expect(reduced(controls)).toMatch(/\.ui-btn:active[^{]*\{\s*transform\s*:\s*none/)
  })

  it('用到的 --ui-ease-out 有定義在 tokens.css', () => {
    expect(css('tokens.css')).toMatch(/--ui-ease-out\s*:\s*cubic-bezier/)
  })
})
