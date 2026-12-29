import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Icon, ICON_NAMES } from '../index.js'

describe('Icon', () => {
  it('每個名稱都畫得出 svg；沒給 label 時是裝飾（aria-hidden）', () => {
    expect(ICON_NAMES).toEqual(
      expect.arrayContaining(['home', 'list', 'stats', 'bell', 'settings', 'check-circle', 'circle', 'chevron-back', 'chevron-forward', 'plus', 'close']),
    )
    for (const name of ICON_NAMES) {
      const { container, unmount } = render(<Icon name={name} />)
      const svg = container.querySelector('svg')
      expect(svg, name).not.toBeNull()
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg).toHaveClass('ui-icon')
      unmount()
    }
  })

  it('給 label 就是有名字的圖片', () => {
    render(<Icon name="home" label="首頁" />)
    expect(screen.getByRole('img', { name: '首頁' })).toBeInTheDocument()
  })
})
