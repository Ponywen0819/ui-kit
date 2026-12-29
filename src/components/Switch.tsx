import { forwardRef, type InputHTMLAttributes } from 'react'
import { classNames } from '../internal/markup.js'

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'role'> {
  checked: boolean
  onChange: (checked: boolean) => void
  /** 對應 aria-label，供螢幕閱讀器唸出名稱 */
  label?: string
}

/** 開關：底層用原生 checkbox 加 role="switch"，鍵盤空白鍵與表單行為都照瀏覽器預設。 */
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
      className={classNames('ui-switch', className)}
      onChange={(e) => onChange(e.target.checked)}
      {...rest}
    />
  )
})
