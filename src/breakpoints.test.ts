// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BREAKPOINTS, mediaUp, READER_MIN_WIDTH } from './index.js'

describe('斷點匯出', () => {
  it('BREAKPOINTS 是 CSS 寫死的那三個值', () => {
    expect(BREAKPOINTS).toEqual({ tablet: 768, desktop: 1024, reader: 1100 })
  })

  it('mediaUp 產生 matchMedia 用的字串：名稱或像素都可以', () => {
    expect(mediaUp('tablet')).toBe('(min-width: 768px)')
    expect(mediaUp('desktop')).toBe('(min-width: 1024px)')
    expect(mediaUp('reader')).toBe('(min-width: 1100px)')
    expect(mediaUp(992)).toBe('(min-width: 992px)')
  })

  it('READER_MIN_WIDTH 跟著 BREAKPOINTS.reader', () => {
    expect(READER_MIN_WIDTH).toBe(BREAKPOINTS.reader)
  })

  it('styles/ 裡每一個 @media (min-width) 都是 BREAKPOINTS 的值（CSS 與 JS 不會各說各話）', () => {
    const dir = new URL('./styles/', import.meta.url)
    const allowed = Object.values(BREAKPOINTS) as number[]
    const found: string[] = []
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.css'))) {
      const src = readFileSync(new URL(f, dir), 'utf8')
      for (const m of src.matchAll(/@media[^{]*min-width:\s*(\d+)px/g)) {
        found.push(`${f}:${m[1]}`)
        expect(allowed, `${f} 的 @media (min-width: ${m[1]}px)`).toContain(Number(m[1]))
      }
    }
    expect(found.length).toBeGreaterThan(0)
  })
})
