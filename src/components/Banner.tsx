import { Children, type ReactElement, type ReactNode } from 'react'
import { classNames } from '../internal/markup.js'

export type BannerTone = 'info' | 'warn' | 'bad'

export interface BannerProps {
  tone?: BannerTone
  live?: boolean
  className?: string
  children?: ReactNode
}

export function Banner({ tone = 'warn', live = false, className, children }: BannerProps): ReactElement | null {
  const isEmpty = Children.toArray(children).every((child) => child === '')
  if (isEmpty && !live) return null
  return (
    <div className={classNames('ui-banner', `ui-banner-${tone}`, className)} role={live ? 'status' : undefined}>
      {isEmpty ? null : children}
    </div>
  )
}
