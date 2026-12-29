import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SiteHeader } from '../index.js'

describe('SiteHeader 的入口連結', () => {
  it('給 portal 時站名前面有回入口的連結，而且不算導覽項', () => {
    const { container } = render(
      <SiteHeader portal={{ href: 'https://home.example/', label: '入口' }} brand="站名" nav={<a href="/a">甲</a>} />,
    )
    const link = screen.getByRole('link', { name: '回到 入口' })
    expect(link).toHaveAttribute('href', 'https://home.example/')
    expect(link.closest('.ui-brand')).toHaveTextContent('站名')
    expect(container.querySelectorAll('.ui-header-nav > a')).toHaveLength(1)
  })

  it('沒給 portal 時沒有這個連結', () => {
    render(<SiteHeader brand="站名" />)
    expect(screen.queryByRole('link')).toBeNull()
  })
})
