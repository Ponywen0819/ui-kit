import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetTheme, root } from '../../test/theme.js'
import { ThemeSelect } from '../index.js'

afterEach(resetTheme)

describe('ThemeSelect', () => {
  it('沒有 data-theme → 顯示「自動」；有就反映出來', () => {
    const { unmount } = render(<ThemeSelect />)
    expect(screen.getByRole('combobox', { name: '配色' })).toHaveValue('auto')
    unmount()
    root.dataset.theme = 'dark'
    render(<ThemeSelect />)
    expect(screen.getByRole('combobox', { name: '配色' })).toHaveValue('dark')
  })

  it('改選項：data-theme 與 localStorage 都跟著變；選回「自動」就清掉', async () => {
    const onChange = vi.fn()
    render(<ThemeSelect onChange={onChange} />)
    const select = screen.getByRole('combobox', { name: '配色' })
    await userEvent.selectOptions(select, '深色')
    expect(root.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    await userEvent.selectOptions(select, '自動')
    expect(select).toHaveValue('auto')
    expect(root.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('theme')).toBeNull()
    expect(onChange.mock.calls).toEqual([['dark'], ['auto']])
  })

  it('文案與 storageKey 可以換', async () => {
    render(<ThemeSelect label="Theme" optionLabels={{ auto: 'System', light: 'Light', dark: 'Dark' }} storageKey="k" />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'Dark')
    expect(localStorage.getItem('k')).toBe('dark')
  })
})
