import type { HtmlTagDescriptor, Plugin } from 'vite'
import { BAR_COLORS, themeInitScript, type ThemeScriptOptions } from './theme-script.js'

export { BAR_COLORS, PAGE_COLORS, DEFAULT_STORAGE_KEY, themeInitScript } from './theme-script.js'
export type { SchemeColors, ThemeScriptOptions } from './theme-script.js'

export interface ThemeInitOptions extends ThemeScriptOptions {
  /** 輸出的檔名（放在網站根目錄、跟著 base），預設 `theme-init.js` */
  fileName?: string
  /** 一併在 <head> 放兩個 theme-color（依系統的淺色／深色），預設 true；index.html 自己有寫的話設 false */
  themeColorMeta?: boolean
}

/**
 * Vite 外掛：輸出 theme-init.js（dev server 也提供），並在 index.html 的 <head> 最前面插入兩個
 * theme-color、最後面插入 <script src>。用外部檔而不是行內 script，CSP 不用放寬。
 */
export function themeInit(options: ThemeInitOptions = {}): Plugin {
  // 開頭的 / 拿掉：emitFile 不收絕對路徑，網址也已經由 base 帶上斜線
  const fileName = (options.fileName ?? 'theme-init.js').replace(/^\/+/, '')
  const code = themeInitScript(options)
  const bar = options.barColors ?? BAR_COLORS
  let base = '/'
  return {
    name: 'ui-kit:theme-init',
    configResolved(config) {
      base = config.base
    },
    configureServer(server) {
      const path = (base.startsWith('/') ? base : '/') + fileName
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== path) return next()
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        res.end(code)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: code })
    },
    transformIndexHtml() {
      const tags: HtmlTagDescriptor[] = []
      if (options.themeColorMeta !== false)
        for (const scheme of ['light', 'dark'] as const)
          tags.push({
            tag: 'meta',
            attrs: { name: 'theme-color', media: `(prefers-color-scheme: ${scheme})`, content: bar[scheme] },
            injectTo: 'head-prepend',
          })
      // 腳本放在 <head> 最後：theme-color（外掛插的或 index.html 自己寫的）都在它前面，執行時才找得到
      tags.push({ tag: 'script', attrs: { src: base + fileName }, injectTo: 'head' })
      return tags
    },
  }
}
