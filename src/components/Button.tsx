import { forwardRef, type ButtonHTMLAttributes } from 'react'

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
  const variantClass = variant !== 'default' && `ui-btn-${variant}`
  if (typeof extra === 'object' && extra !== null) {
    return ['ui-btn', variantClass, extra.block && 'ui-btn-block', extra.className].filter(Boolean).join(' ')
  }
  return ['ui-btn', variantClass, extra].filter(Boolean).join(' ')
}

/** 預設 type="button"：放在 form 裡也不會意外送出。 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'default', block, className, type = 'button', ...rest },
  ref,
) {
  // oxlint-disable-next-line react/button-has-type -- type 由 props 給，預設 button
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass(variant, block ? { block, className } : className)}
      {...rest}
    />
  )
})
