import { afterEach, describe, expect, it } from 'vitest'
import { readStyle } from '../test/styles.js'
import { addThemeColorMeta, blockStorage, resetTheme, root } from '../test/theme.js'
import { BAR_COLORS, PAGE_COLORS, themeInitScript } from './index.js'

const run = (script = themeInitScript()) => new Function(script)()

afterEach(resetTheme)

describe('themeInitScript', () => {
  it.each(['light', 'dark'])('儲存的值是 %s → 套到 <html>', (theme) => {
    localStorage.setItem('theme', theme)
    run()
    expect(root.dataset.theme).toBe(theme)
  })

  it.each([null, 'evil', ''])('儲存的值是 %j → 不設屬性（自動）', (value) => {
    if (value !== null) localStorage.setItem('theme', value)
    run()
    expect(root.dataset.theme).toBeUndefined()
  })

  it('localStorage 不能用（丟例外）→ 不丟、不設屬性', () => {
    blockStorage('getItem')
    expect(() => run()).not.toThrow()
    expect(root.dataset.theme).toBeUndefined()
  })

  it('存的是深色：開頁前就把 theme-color 換成深色（裝成 App 時狀態列不會是一條白）', () => {
    const meta = addThemeColorMeta({ content: '#ffffff' })
    localStorage.setItem('theme', 'dark')
    run()
    expect(meta.content).toBe(BAR_COLORS.dark)
  })

  it('自訂鍵與顏色；值會被正確跳脫', () => {
    const key = 'a\'b"c</script>'
    const meta = addThemeColorMeta()
    localStorage.setItem(key, 'light')
    run(themeInitScript({ storageKey: key, barColors: { light: '#123456', dark: '#000' } }))
    expect(root.dataset.theme).toBe('light')
    expect(meta.content).toBe('#123456')
  })

  it('不留全域變數', () => {
    localStorage.setItem('theme', 'dark')
    run()
    expect('t' in window).toBe(false)
    expect('metas' in window).toBe(false)
  })

  it('值裡的 < 被跳脫：貼成行內 <script> 也不會被 </script> 提早結束', () => {
    expect(themeInitScript({ storageKey: '</script><b>' })).not.toContain('</script>')
  })
})

describe('JS 常數與 tokens.css 一致', () => {
  const css = readStyle('tokens.css')

  it.each([
    ['--page', BAR_COLORS],
    ['--page', PAGE_COLORS],
  ] as const)('%s', (name, colors) => {
    expect(css).toContain(`${name}: light-dark(${colors.light}, ${colors.dark});`)
  })
})
