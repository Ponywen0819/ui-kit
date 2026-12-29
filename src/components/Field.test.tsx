import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Field } from '../index.js'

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

  it('suffix 顯示在控制項旁，並用 aria-describedby 串給控制項', () => {
    render(
      <Field label="里程" suffix="km" hint="儀表板上的數字">
        {(p) => <input className="ui-input" {...p} />}
      </Field>,
    )
    const input = screen.getByLabelText('里程')
    const suffix = screen.getByText('km')
    expect(suffix).toHaveClass('ui-field-suffix')
    expect(suffix.closest('.ui-field-control')).toContainElement(input)
    expect(suffix.id).not.toBe('')
    expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(suffix.id)
    expect(input).toHaveAccessibleDescription(/km/)
    expect(input).toHaveAccessibleDescription(/儀表板上的數字/)
  })

  it('沒有 suffix 時不產生後綴元素', () => {
    const { container } = render(<Field label="備註">{(p) => <input {...p} />}</Field>)
    expect(container.querySelector('.ui-field-suffix')).toBeNull()
  })

  it('錯誤訊息是 role="alert"，出現時會被報讀', () => {
    function Host() {
      const [err, setErr] = useState<string | undefined>()
      return (
        <>
          <Field label="金額" suffix="元" error={err}>
            {(p) => <input {...p} />}
          </Field>
          <button type="button" onClick={() => setErr('請輸入金額')}>
            驗證
          </button>
        </>
      )
    }
    render(<Host />)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '驗證' }))
    expect(screen.getByRole('alert')).toHaveTextContent('請輸入金額')
    expect(screen.getByLabelText('金額')).toHaveAttribute('aria-invalid', 'true')
  })
})
