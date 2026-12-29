import type { HtmlTagDescriptor, Plugin } from 'vite'
import { BAR_COLORS, themeInitScript, type SchemeColors, type ThemeScriptOptions } from './theme-script.js'

export { BAR_COLORS, PAGE_COLORS, DEFAULT_STORAGE_KEY, themeInitScript } from './theme-script.js'
export type { SchemeColors, ThemeScriptOptions } from './theme-script.js'

export interface ThemeInitOptions extends ThemeScriptOptions {
  fileName?: string
  themeColorMeta?: boolean
}

function themeColorTags(colors: SchemeColors): HtmlTagDescriptor[] {
  return (['light', 'dark'] as const).map((scheme) => ({
    tag: 'meta',
    attrs: { name: 'theme-color', media: `(prefers-color-scheme: ${scheme})`, content: colors[scheme] },
    injectTo: 'head-prepend',
  }))
}

export function themeInit(options: ThemeInitOptions = {}): Plugin {
  const fileName = (options.fileName ?? 'theme-init.js').replace(/^\/+/, '')
  const code = themeInitScript(options)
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
      const metaTags = options.themeColorMeta === false ? [] : themeColorTags(options.barColors ?? BAR_COLORS)
      return [...metaTags, { tag: 'script', attrs: { src: base + fileName }, injectTo: 'head' }]
    },
  }
}
