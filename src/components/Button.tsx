import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { classNames } from '../internal/markup.js'

export type ButtonVariant = 'default' | 'primary' | 'warning' | 'danger'

export interface ButtonClassOptions {
  block?: boolean
  className?: string
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  block?: boolean
}

export function buttonClass(variant: ButtonVariant = 'default', extra?: string | ButtonClassOptions): string {
  const { block, className }: ButtonClassOptions = typeof extra === 'string' ? { className: extra } : (extra ?? {})
  return classNames('ui-btn', variant !== 'default' && `ui-btn-${variant}`, block && 'ui-btn-block', className)
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, block, className, type = 'button', ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, { block, className })} {...rest} />
})
