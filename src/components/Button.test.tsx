import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button, buttonClass } from '../index.js'

describe('Button、buttonClass', () => {
  it('Button 預設 type=button；buttonClass 給連結用', () => {
    render(<Button variant="danger">刪除</Button>)
    expect(screen.getByRole('button', { name: '刪除' })).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', { name: '刪除' })).toHaveClass('ui-btn', 'ui-btn-danger')
    expect(buttonClass()).toBe('ui-btn')
    expect(buttonClass('primary', 'wide')).toBe('ui-btn ui-btn-primary wide')
  })

  it('variant="warning" 與 block（滿寬）', () => {
    render(
      <Button variant="warning" block>
        仍要儲存
      </Button>,
    )
    const btn = screen.getByRole('button', { name: '仍要儲存' })
    expect(btn).toHaveClass('ui-btn', 'ui-btn-warning', 'ui-btn-block')
  })

  it('buttonClass 的舊用法不變，也能要滿寬', () => {
    expect(buttonClass('primary', 'x')).toBe('ui-btn ui-btn-primary x')
    expect(buttonClass('primary', { block: true })).toBe('ui-btn ui-btn-primary ui-btn-block')
  })
})
