import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressBar, Spinner } from '../index.js'

describe('Spinner', () => {
  it('Spinner 是有名字的 status', () => {
    render(<Spinner />)
    expect(screen.getByRole('status', { name: '載入中' })).toHaveClass('ui-spinner')
  })
})

describe('ProgressBar', () => {
  it('ProgressBar 的值換成 0–100，超出範圍會夾住，tone 變成 class', () => {
    const { rerender } = render(<ProgressBar value={0.42} tone="warning" label="進度" />)
    const bar = screen.getByRole('progressbar', { name: '進度' })
    expect(bar).toHaveAttribute('aria-valuenow', '42')
    expect(bar).toHaveClass('ui-progress', 'ui-progress-warning')
    rerender(<ProgressBar value={1.7} label="進度" />)
    expect(screen.getByRole('progressbar', { name: '進度' })).toHaveAttribute('aria-valuenow', '100')
  })
})
