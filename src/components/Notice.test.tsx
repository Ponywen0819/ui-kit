import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Loading, Notice } from '../index.js'

describe('Notice、Loading', () => {
  it('Notice 設分頁標題；Loading 是 status', () => {
    render(
      <>
        <Notice title="找不到">沒有這一頁</Notice>
        <Loading />
      </>,
    )
    expect(document.title).toBe('找不到')
    expect(screen.getByRole('heading', { name: '找不到' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('載入中…')
  })

  it('Notice documentTitle={false} 不動分頁標題', () => {
    document.title = '原本的'
    render(<Notice title="別的" documentTitle={false} />)
    expect(document.title).toBe('原本的')
    expect(screen.getByRole('heading', { name: '別的' })).toBeInTheDocument()
  })
})
