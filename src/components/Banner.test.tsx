import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Banner } from '../index.js'

describe('Banner', () => {
  it('不是 live：沒內容就不畫', () => {
    const { container } = render(<Banner>{null}</Banner>)
    expect(container).toBeEmptyDOMElement()
  })

  it('live：沒內容也常駐 role=status（內容從無到有才會被唸）', () => {
    const { rerender } = render(<Banner live>{false}</Banner>)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    rerender(
      <Banner live tone="bad">
        離線中
      </Banner>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('離線中')
    expect(screen.getByRole('status')).toHaveClass('ui-banner', 'ui-banner-bad')
  })

  it('Banner：條件式的內容全都不成立也算空的（不是 live 就不畫）', () => {
    const offline = false
    const expiring = false
    const { container } = render(
      <Banner>
        {offline && '離線'}
        {expiring && '快到期'}
      </Banner>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
