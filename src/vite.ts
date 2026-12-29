import type { HtmlTagDescriptor, Plugin } from 'vite'
import { BAR_COLORS, themeInitScript, type ThemeScriptOptions } from './theme-script.js'

export { BAR_COLORS, PAGE_COLORS, DEFAULT_STORAGE_KEY, themeInitScript } from './theme-script.js'
export type { SchemeColors, ThemeScriptOptions } from './theme-script.js'

export interface ThemeInitOptions extends ThemeScriptOptions {
  fileName?: string
  themeColorMeta?: boolean
}

export function themeInit(options: ThemeInitOptions = {}): Plugin {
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
      tags.push({ tag: 'script', attrs: { src: base + fileName }, injectTo: 'head' })
      return tags
    },
  }
}
