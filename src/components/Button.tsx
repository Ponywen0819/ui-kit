import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { classNames } from '../internal/markup.js'

export type ButtonVariant = 'default' | 'primary' | 'warning' | 'danger'

export interface ButtonClassOptions {
  block?: boolean
  className?: string
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** 滿寬按鈕（display: flex; width: 100%） */
  block?: boolean
}

/** 按鈕的 class：給要長得像按鈕的連結（例如 router 的 Link）用。 */
export function buttonClass(variant: ButtonVariant = 'default', extra?: string | ButtonClassOptions): string {
  const { block, className }: ButtonClassOptions = typeof extra === 'string' ? { className: extra } : (extra ?? {})
  return classNames('ui-btn', variant !== 'default' && `ui-btn-${variant}`, block && 'ui-btn-block', className)
}

/** 預設 type="button"：放在 form 裡也不會意外送出。 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, block, className, type = 'button', ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, { block, className })} {...rest} />
})
