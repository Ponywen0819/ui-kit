import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Meter, Tabs } from '../index.js'

describe('Meter', () => {
  it('百分比四捨五入，超出 0–1 夾住，沒有資料顯示 —', () => {
    const { container, rerender } = render(<Meter value={2 / 3} />)
    expect(container).toHaveTextContent('67%')
    expect(container.querySelector<HTMLElement>('.ui-meter-fill')!.style.width).toBe('67%')
    rerender(<Meter value={1.4} />)
    expect(container).toHaveTextContent('100%')
    rerender(<Meter value={null} />)
    expect(container).toHaveTextContent('—')
    expect(container.querySelector('.ui-meter')).toBeNull()
  })
})

describe('Tabs', () => {
  it('有名稱的 nav，連結照原樣放', () => {
    render(
      <Tabs label="維運">
        <a href="/ops" aria-current="page">
          執行
        </a>
      </Tabs>,
    )
    expect(screen.getByRole('navigation', { name: '維運' })).toContainElement(screen.getByRole('link', { current: 'page' }))
  })
})
