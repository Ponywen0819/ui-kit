import type { ReactElement } from 'react'
import { classNames, toPercent } from '../internal/markup.js'

export interface SpinnerProps {
  label?: string
  size?: number
  className?: string
}

export function Spinner({ label = '載入中', size = 20, className }: SpinnerProps): ReactElement {
  return (
    <span
      role="status"
      aria-label={label}
      className={classNames('ui-spinner', className)}
      style={{ width: size, height: size }}
    />
  )
}

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

export interface ProgressBarProps {
  value: number
  tone?: ProgressTone
  label?: string
  className?: string
}

export function ProgressBar({ value, tone = 'primary', label, className }: ProgressBarProps): ReactElement {
  const percent = Number.isFinite(value) ? toPercent(value) : 0

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={classNames('ui-progress', `ui-progress-${tone}`, className)}
    >
      <div className="ui-progress-fill" style={{ width: `${percent}%` }} />
    </div>
  )
}
