import { describe, expect, it } from 'vitest'
import { readStyle } from '../test/styles.js'

/** 找出「選擇器包含 selector」的所有規則內容，合併成一段字串 */
function declarationsFor(source: string, selector: string): string {
  return [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(',').some((s) => s.trim().includes(selector)))
    .map(([, , declarations]) => declarations)
    .join('\n')
}

function reducedMotionRules(source: string): string {
  return /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? ''
}

const controls = readStyle('controls.css')
const app = readStyle('app.css')
const overlays = readStyle('overlays.css')
const all = ['tokens.css', 'base.css', 'layout.css', 'controls.css', 'lists.css', 'overlays.css', 'app.css'].map(readStyle).join('\n')

describe('表單控制項樣式', () => {
  it('textarea.ui-input：可垂直拉伸、行高與最小高度', () => {
    const r = declarationsFor(controls, 'textarea.ui-input')
    expect(r).toMatch(/resize\s*:\s*vertical/)
    expect(r).toMatch(/min-height\s*:/)
    expect(r).toMatch(/line-height\s*:/)
  })

  it('日期／時間輸入：關掉 iOS 原生外觀、文字靠左、和其他欄位同高', () => {
    const r = declarationsFor(controls, ".ui-input[type='date']")
    expect(r).toMatch(/-webkit-appearance\s*:\s*none/)
    expect(r).toMatch(/appearance\s*:\s*none/)
    expect(r).toMatch(/min-height\s*:/)
    expect(declarationsFor(controls, ".ui-input[type='time']")).not.toBe('')
    expect(declarationsFor(controls, ".ui-input[type='datetime-local']")).not.toBe('')
    expect(declarationsFor(controls, '::-webkit-date-and-time-value')).toMatch(/text-align\s*:\s*(left|start)/)
  })

  it('Field 後綴：控制項與單位排在同一列', () => {
    expect(declarationsFor(controls, '.ui-field-control')).toMatch(/display\s*:\s*(flex|grid)/)
    expect(declarationsFor(controls, '.ui-field-suffix')).toMatch(/color\s*:/)
  })

  it('ChipSelect 有樣式（含選取與提示點）', () => {
    expect(declarationsFor(all, '.ui-chip-select')).not.toBe('')
    expect(declarationsFor(all, '.ui-chip')).not.toBe('')
    expect(declarationsFor(all, ".ui-chip[aria-pressed='true']")).toMatch(/background|color/)
    expect(declarationsFor(all, '.ui-chip-dot')).not.toBe('')
  })
})

describe('App 外框樣式', () => {
  it('有 onRefresh 的內容區關掉原生回彈', () => {
    expect(declarationsFor(app, '.ui-app-content-refresh')).toMatch(/overscroll-behavior(-y)?\s*:\s*none/)
  })

  it('TabBarAction、SideNav、MenuButton 有樣式', () => {
    expect(declarationsFor(all, '.ui-tab-action')).not.toBe('')
    expect(declarationsFor(all, '.ui-tab-action-circle')).toMatch(/border-radius/)
    expect(declarationsFor(all, '.ui-sidenav')).not.toBe('')
    expect(declarationsFor(all, ".ui-sidenav-link[aria-current='page']")).not.toBe('')
    expect(declarationsFor(all, '.ui-menu')).toMatch(/position\s*:\s*absolute/)
    expect(declarationsFor(all, '.ui-menu-item')).not.toBe('')
  })
})

describe('Sheet 退場動畫', () => {
  it('sheet 往下滑出、dialog 淡出，背景也淡出', () => {
    expect(declarationsFor(overlays, ".ui-sheet[data-state='closing']")).toMatch(/animation\s*:/)
    expect(declarationsFor(overlays, ".ui-dialog[data-state='closing']")).toMatch(/animation\s*:/)
    expect(declarationsFor(overlays, "[data-state='closing'] .ui-backdrop")).toMatch(/animation\s*:|opacity/)
    expect(overlays).toMatch(/@keyframes\s+ui-sheet-down/)
  })

  it('減少動態效果時退場也不播動畫', () => {
    expect(reducedMotionRules(overlays)).toContain("[data-state='closing']")
  })
})

describe('動畫', () => {
  it('背景遮罩淡入、按鈕有按壓回饋，減少動態效果時都關掉', () => {
    expect(overlays).toMatch(/\.ui-backdrop\s*\{[^}]*animation\s*:\s*ui-fade-in/)
    expect(reducedMotionRules(overlays)).toMatch(/^\s*\.ui-backdrop,/m)
    expect(declarationsFor(controls, '.ui-btn:active')).toMatch(/scale/)
    expect(reducedMotionRules(controls)).toMatch(/\.ui-btn:active[^{]*\{\s*transform\s*:\s*none/)
  })

  it('用到的 --ui-ease-out 有定義在 tokens.css', () => {
    expect(readStyle('tokens.css')).toMatch(/--ui-ease-out\s*:\s*cubic-bezier/)
  })
})
