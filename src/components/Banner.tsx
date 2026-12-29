import { Children, type ReactElement, type ReactNode } from 'react'

export type BannerTone = 'info' | 'warn' | 'bad'

export interface BannerProps {
  tone?: BannerTone
  live?: boolean
  className?: string
  children?: ReactNode
}

export function Banner({ tone = 'warn', live = false, className, children }: BannerProps): ReactElement | null {
  const empty = Children.toArray(children).every((c) => c === '')
  if (!live && empty) return null
  const cls = `ui-banner ui-banner-${tone}${className ? ` ${className}` : ''}`
  return live ? (
    <div className={cls} role="status">
      {empty ? null : children}
    </div>
  ) : (
    <div className={cls}>{children}</div>
  )
}
