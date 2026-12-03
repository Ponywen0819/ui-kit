import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  Button,
  buttonClass,
  Field,
  Icon,
  ICON_NAMES,
  ProgressBar,
  SegmentedControl,
  Spinner,
  Switch,
} from '../index.js'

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

describe('Field', () => {
  it('label 對到控制項；hint、error 都是它的描述，有 error 時 aria-invalid', () => {
    render(
      <Field label="里程" hint="整數公里" error="必填">
        {(p) => <input {...p} className="ui-input" />}
      </Field>,
    )
    const input = screen.getByLabelText('里程')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription(/整數公里/)
    expect(input).toHaveAccessibleDescription(/必填/)
    expect(input.closest('.ui-field')).toHaveClass('ui-field-invalid')
  })

  it('沒有 error 時不帶 aria-invalid', () => {
    render(<Field label="備註">{(p) => <textarea {...p} />}</Field>)
    expect(screen.getByLabelText('備註')).not.toHaveAttribute('aria-invalid')
  })
})

describe('Button 的新變化', () => {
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

describe('Spinner、ProgressBar', () => {
  it('Spinner 是有名字的 status', () => {
    render(<Spinner />)
    expect(screen.getByRole('status', { name: '載入中' })).toHaveClass('ui-spinner')
  })

  it('ProgressBar 的值換成 0–100，超出範圍會夾住，tone 變成 class', () => {
    const { rerender } = render(<ProgressBar value={0.42} tone="warning" label="進度" />)
    const bar = screen.getByRole('progressbar', { name: '進度' })
    expect(bar).toHaveAttribute('aria-valuenow', '42')
    expect(bar).toHaveClass('ui-progress', 'ui-progress-warning')
    rerender(<ProgressBar value={1.7} label="進度" />)
    expect(screen.getByRole('progressbar', { name: '進度' })).toHaveAttribute('aria-valuenow', '100')
  })
})
