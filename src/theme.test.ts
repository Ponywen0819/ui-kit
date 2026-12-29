import { afterEach, describe, expect, it } from 'vitest'
import { addThemeColorMeta, blockStorage, resetTheme, root } from '../test/theme.js'
import { readTheme, setTheme } from './index.js'

afterEach(resetTheme)

describe('setTheme', () => {
  it('light／dark：設 data-theme 並存進 localStorage', () => {
    setTheme('dark')
    expect(root.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    setTheme('light')
    expect(root.dataset.theme).toBe('light')
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('auto：移除屬性與儲存的值（回到跟系統）', () => {
    setTheme('dark')
    setTheme('auto')
    expect(root.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('theme')).toBeNull()
  })

  it('自訂 storageKey', () => {
    setTheme('dark', { storageKey: 'my-app-theme' })
    expect(localStorage.getItem('my-app-theme')).toBe('dark')
    expect(localStorage.getItem('theme')).toBeNull()
  })

  it('localStorage 不能用（丟例外）：不丟，這次照樣套用', () => {
    blockStorage('setItem')
    blockStorage('removeItem')
    expect(() => setTheme('dark')).not.toThrow()
    expect(root.dataset.theme).toBe('dark')
    expect(() => setTheme('auto')).not.toThrow()
    expect(root.dataset.theme).toBeUndefined()
  })
})

describe('readTheme', () => {
  it('沒有屬性、亂值 → auto；light／dark 原樣', () => {
    expect(readTheme()).toBe('auto')
    root.dataset.theme = 'evil'
    expect(readTheme()).toBe('auto')
    root.dataset.theme = 'dark'
    expect(readTheme()).toBe('dark')
    root.dataset.theme = 'light'
    expect(readTheme()).toBe('light')
  })
})

describe('狀態列顏色（theme-color）', () => {
  const metas = () => [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => [m.media, m.content])
  const addMetas = () => {
    addThemeColorMeta({ media: '(prefers-color-scheme: light)', content: '#f5f5f3' })
    addThemeColorMeta({ media: '(prefers-color-scheme: dark)', content: '#151617' })
  }

  it('選固定的主題：兩個都換成那一色；自動：各自回到依系統的顏色', () => {
    addMetas()
    setTheme('dark')
    expect(metas()).toEqual([
      ['(prefers-color-scheme: light)', '#151617'],
      ['(prefers-color-scheme: dark)', '#151617'],
    ])
    setTheme('light')
    expect(metas()).toEqual([
      ['(prefers-color-scheme: light)', '#f5f5f3'],
      ['(prefers-color-scheme: dark)', '#f5f5f3'],
    ])
    setTheme('auto')
    expect(metas()).toEqual([
      ['(prefers-color-scheme: light)', '#f5f5f3'],
      ['(prefers-color-scheme: dark)', '#151617'],
    ])
  })

  it('自訂顏色', () => {
    addMetas()
    setTheme('dark', { barColors: { light: '#eeeeee', dark: '#000000' } })
    expect(metas().map(([, c]) => c)).toEqual(['#000000', '#000000'])
  })
})
