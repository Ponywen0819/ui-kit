import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChipSelect } from '../index.js'

describe('ChipSelect', () => {
  const options = [
    { value: 'oil', label: '機油' },
    { value: 'tire', label: '輪胎' },
    { value: 'brake', label: '煞車' },
  ] as const

  it('一組可切換的按鈕：aria-pressed 反映選取，點了呼叫 onToggle', async () => {
    const onToggle = vi.fn()
    render(<ChipSelect label="保養項目" options={options} selected={['tire']} onToggle={onToggle} />)
    const group = screen.getByRole('group', { name: '保養項目' })
    const buttons = Array.from(group.querySelectorAll('button'))
    expect(buttons.map((b) => b.textContent)).toEqual(['機油', '輪胎', '煞車'])
    expect(screen.getByRole('button', { name: '輪胎' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '機油' })).toHaveAttribute('aria-pressed', 'false')
    for (const b of buttons) expect(b).toHaveAttribute('type', 'button')
    await userEvent.click(screen.getByRole('button', { name: '煞車' }))
    expect(onToggle).toHaveBeenCalledWith('brake')
  })

  it('hinted 的項目多一個有名字的提示點', () => {
    render(
      <ChipSelect label="保養項目" options={options} selected={[]} onToggle={() => {}} hinted={['oil']} hintLabel="即將到期" />,
    )
    const oil = screen.getByRole('button', { name: /機油/ })
    expect(oil).toHaveClass('ui-chip-hinted')
    expect(oil.querySelector('.ui-chip-dot')).not.toBeNull()
    expect(screen.getByRole('img', { name: '即將到期' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '輪胎' }).querySelector('.ui-chip-dot')).toBeNull()
  })
})
