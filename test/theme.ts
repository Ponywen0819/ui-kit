import { vi } from 'vitest'

export const root = document.documentElement

export function addThemeColorMeta({ media = '', content = '' } = {}): HTMLMetaElement {
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.media = media
  meta.content = content
  document.head.append(meta)
  return meta
}

export function blockStorage(method: 'getItem' | 'setItem' | 'removeItem') {
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError')
  })
}

export function resetTheme() {
  vi.restoreAllMocks()
  localStorage.clear()
  delete root.dataset.theme
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove())
}
