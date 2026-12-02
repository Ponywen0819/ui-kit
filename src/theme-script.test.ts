import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BAR_COLORS, PAGE_COLORS, themeInitScript } from './theme-script'

const root = document.documentElement
const run = (script = themeInitScript()) => new Function(script)()

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  delete root.dataset.theme
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
})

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
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(() => run()).not.toThrow()
    expect(root.dataset.theme).toBeUndefined()
  })

  it('存的是深色：開頁前就把 theme-color 換成深色（裝成 App 時狀態列不會是一條白）', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = '#ffffff'
    document.head.append(meta)
    localStorage.setItem('theme', 'dark')
    run()
    expect(meta.content).toBe(BAR_COLORS.dark)
  })

  it('自訂鍵與顏色；值會被正確跳脫', () => {
    const key = 'a\'b"c</script>'
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.append(meta)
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
})

describe('JS 常數與 tokens.css 一致', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8') // vitest 的工作目錄是專案根目錄
  it.each([
    ['--card', BAR_COLORS],
    ['--page', PAGE_COLORS],
  ] as const)('%s', (name, colors) => {
    expect(css).toContain(`${name}: light-dark(${colors.light}, ${colors.dark});`)
  })
})

describe('themeInitScript 的輸出', () => {
  it('值裡的 < 被跳脫：貼成行內 <script> 也不會被 </script> 提早結束', () => {
    expect(themeInitScript({ storageKey: '</script><b>' })).not.toContain('</script>')
  })
})
