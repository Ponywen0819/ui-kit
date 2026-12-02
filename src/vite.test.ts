import type { HtmlTagDescriptor } from 'vite'
import { describe, expect, it, vi } from 'vitest'
import { themeInit } from './vite'

type Hook = (this: unknown, ...args: unknown[]) => unknown
const hook = (plugin: ReturnType<typeof themeInit>, name: string) => plugin[name as keyof typeof plugin] as unknown as Hook

function setup(options?: Parameters<typeof themeInit>[0], base = '/') {
  const plugin = themeInit(options)
  hook(plugin, 'configResolved').call({}, { base })
  return plugin
}

describe('themeInit（Vite 外掛）', () => {
  it('<head> 最前面放 theme-color、最後面放 script（index.html 自己寫的 theme-color 也在 script 前面）', () => {
    const tags = hook(setup(), 'transformIndexHtml').call({}) as HtmlTagDescriptor[]
    expect(tags.map((t) => [t.tag, t.attrs?.media ?? t.attrs?.src, t.injectTo])).toEqual([
      ['meta', '(prefers-color-scheme: light)', 'head-prepend'],
      ['meta', '(prefers-color-scheme: dark)', 'head-prepend'],
      ['script', '/theme-init.js', 'head'],
    ])
  })

  it('themeColorMeta: false 只放 script；script 跟著 base', () => {
    const tags = hook(setup({ themeColorMeta: false }, '/app/'), 'transformIndexHtml').call({}) as HtmlTagDescriptor[]
    expect(tags).toEqual([{ tag: 'script', attrs: { src: '/app/theme-init.js' }, injectTo: 'head' }])
  })

  it('建置時輸出 theme-init.js（內容就是 themeInitScript）', () => {
    const emitFile = vi.fn()
    hook(setup({ storageKey: 'k' }), 'generateBundle').call({ emitFile })
    expect(emitFile).toHaveBeenCalledWith(expect.objectContaining({ type: 'asset', fileName: 'theme-init.js' }))
    expect(emitFile.mock.calls[0]![0].source).toContain('localStorage.getItem("k")')
  })

  it('dev server 提供同一份腳本，其他路徑放行', () => {
    let middleware: Hook = () => {}
    hook(setup(), 'configureServer').call({}, { middlewares: { use: (fn: Hook) => (middleware = fn) } })
    const res = { setHeader: vi.fn(), end: vi.fn() }
    const next = vi.fn()
    middleware({ url: '/theme-init.js?v=1' }, res, next)
    expect(res.end).toHaveBeenCalledWith(expect.stringContaining('localStorage.getItem("theme")'))
    expect(next).not.toHaveBeenCalled()
    middleware({ url: '/other.js' }, res, next)
    expect(next).toHaveBeenCalledOnce()
  })
})

describe('themeInit 的 fileName', () => {
  it('開頭的 / 會拿掉：輸出檔與網址都對', () => {
    const plugin = setup({ fileName: '/js/theme.js', themeColorMeta: false }, '/app/')
    const emitFile = vi.fn()
    hook(plugin, 'generateBundle').call({ emitFile })
    expect(emitFile.mock.calls[0]![0].fileName).toBe('js/theme.js')
    expect(hook(plugin, 'transformIndexHtml').call({})).toEqual([{ tag: 'script', attrs: { src: '/app/js/theme.js' }, injectTo: 'head' }])
  })
})
