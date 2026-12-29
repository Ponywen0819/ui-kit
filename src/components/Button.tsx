import { forwardRef, type ButtonHTMLAttributes } from 'react'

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
  const variantClass = variant !== 'default' && `ui-btn-${variant}`
  if (typeof extra === 'object' && extra !== null) {
    return ['ui-btn', variantClass, extra.block && 'ui-btn-block', extra.className].filter(Boolean).join(' ')
  }
  return ['ui-btn', variantClass, extra].filter(Boolean).join(' ')
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'default', block, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass(variant, block ? { block, className } : className)}
      {...rest}
    />
  )
})
