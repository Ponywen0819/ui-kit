import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Boom, silenceReactErrorLog } from '../../test/errors.js'
import { isChunkError, PageErrorBoundary } from '../index.js'

const CHUNK_ERROR_MESSAGE = {
  chrome: 'Failed to fetch dynamically imported module: x',
  firefox: 'error loading dynamically imported module: x',
  safari: 'Importing a module script failed.',
}

describe('PageErrorBoundary', () => {
  it('分包載不到（新版接手清掉舊檔）：說明網頁已更新，給重新載入', () => {
    silenceReactErrorLog()
    render(
      <PageErrorBoundary>
        <Boom message="Failed to fetch dynamically imported module: /assets/Page-abc.js" />
      </PageErrorBoundary>,
    )
    expect(screen.getByRole('heading', { name: '網頁已更新' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新載入' })).toHaveClass('ui-btn', 'ui-btn-primary')
  })

  it('其他錯誤：說畫面出錯；文案可換；onError 取代 console.error', () => {
    silenceReactErrorLog()
    const onError = vi.fn()
    render(
      <PageErrorBoundary labels={{ errorTitle: 'Oops' }} onError={onError}>
        <Boom message="x is undefined" />
      </PageErrorBoundary>,
    )
    expect(screen.getByRole('heading', { name: 'Oops' })).toBeInTheDocument()
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'x is undefined' }), expect.anything())
  })

  it('兩欄版面出錯：錯誤畫面放在 ReaderShell 裡，#content 還在', () => {
    silenceReactErrorLog()
    render(
      <PageErrorBoundary reader>
        <Boom message="x" />
      </PageErrorBoundary>,
    )
    expect(document.getElementById('content')).toContainElement(screen.getByRole('heading', { name: '畫面出錯了' }))
  })

  it('isChunkError 認得各瀏覽器的訊息', () => {
    expect(isChunkError(new TypeError(CHUNK_ERROR_MESSAGE.chrome))).toBe(true)
    expect(isChunkError(new TypeError(CHUNK_ERROR_MESSAGE.firefox))).toBe(true)
    expect(isChunkError(new TypeError(CHUNK_ERROR_MESSAGE.safari))).toBe(true)
    expect(isChunkError(new TypeError('Failed to fetch'))).toBe(false)
    expect(isChunkError('nope')).toBe(false)
  })
})
