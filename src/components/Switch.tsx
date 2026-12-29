import { forwardRef, type InputHTMLAttributes } from 'react'

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'role'> {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { checked, onChange, label, className, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      type="checkbox"
      role="switch"
      checked={checked}
      aria-label={label ?? ariaLabel}
      className={['ui-switch', className].filter(Boolean).join(' ')}
      onChange={(e) => onChange(e.target.checked)}
      {...rest}
    />
  )
})
