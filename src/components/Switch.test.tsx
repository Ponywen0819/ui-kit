import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Switch } from '../index.js'

describe('Switch', () => {
  it('是 role=switch 的 checkbox，點了回傳新的值', async () => {
    const onChange = vi.fn()
    render(<Switch label="啟用" checked={false} onChange={onChange} />)
    const sw = screen.getByRole('switch', { name: '啟用' })
    expect(sw).not.toBeChecked()
    expect(sw).toHaveClass('ui-switch')
    await userEvent.click(sw)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('disabled 時點不動', async () => {
    const onChange = vi.fn()
    render(<Switch label="啟用" checked onChange={onChange} disabled />)
    await userEvent.click(screen.getByRole('switch', { name: '啟用' }))
    expect(onChange).not.toHaveBeenCalled()
  })
})
