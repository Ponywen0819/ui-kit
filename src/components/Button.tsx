import { forwardRef, type ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'default' | 'primary' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

/** 按鈕的 class：給要長得像按鈕的連結（例如 router 的 Link）用。 */
export function buttonClass(variant: ButtonVariant = 'default', extra?: string): string {
  return ['ui-btn', variant !== 'default' && `ui-btn-${variant}`, extra].filter(Boolean).join(' ')
}

/** 預設 type="button"：放在 form 裡也不會意外送出。 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'default', className, type = 'button', ...rest },
  ref,
) {
  // oxlint-disable-next-line react/button-has-type -- type 由 props 給，預設 button
  return <button ref={ref} type={type} className={buttonClass(variant, className)} {...rest} />
})
