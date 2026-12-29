import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SegmentedControl } from '../index.js'

describe('SegmentedControl', () => {
  const OPTIONS = [
    { value: 'all', label: '全部' },
    { value: 'fuel', label: '加油' },
    { value: 'maintenance', label: '保養' },
  ] as const

  function Demo({ onChange }: { onChange?: (v: string) => void }) {
    const [v, setV] = useState<string>('all')
    return (
      <SegmentedControl
        label="篩選"
        value={v}
        options={OPTIONS}
        onChange={(next) => {
          setV(next)
          onChange?.(next)
        }}
      />
    )
  }

  it('radiogroup：目前值 aria-checked，點別的就換', async () => {
    const onChange = vi.fn()
    render(<Demo onChange={onChange} />)
    const group = screen.getByRole('radiogroup', { name: '篩選' })
    expect(group).toHaveClass('ui-segmented')
    expect(screen.getByRole('radio', { name: '全部' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('radio', { name: '加油' }))
    expect(onChange).toHaveBeenLastCalledWith('fuel')
    expect(screen.getByRole('radio', { name: '加油' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '全部' })).toHaveAttribute('aria-checked', 'false')
  })

  it('只有選中的那個在 Tab 順序裡；方向鍵移動並選取（頭尾循環）', async () => {
    const onChange = vi.fn()
    render(<Demo onChange={onChange} />)
    expect(screen.getByRole('radio', { name: '全部' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', { name: '加油' })).toHaveAttribute('tabindex', '-1')
    await userEvent.tab()
    expect(screen.getByRole('radio', { name: '全部' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('fuel')
    expect(screen.getByRole('radio', { name: '加油' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith('maintenance')
    expect(screen.getByRole('radio', { name: '保養' })).toHaveFocus()
  })
})
