import type { ReactElement } from 'react'

export interface SpinnerProps {
  /** 輔助科技唸出的狀態文字，預設「載入中」 */
  label?: string
  /** 圓環直徑（px），預設 20 */
  size?: number
  className?: string
}

/** 轉圈的載入指示器（role="status"）。 */
export function Spinner({ label = '載入中', size = 20, className }: SpinnerProps): ReactElement {
  return (
    <span
      role="status"
      aria-label={label}
      className={['ui-spinner', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
    />
  )
}

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

export interface ProgressBarProps {
  /** 0 到 1 的比例，超出範圍會自動夾在 0–100% */
  value: number
  tone?: ProgressTone
  label?: string
  className?: string
}

/** 水平進度條（role="progressbar"）。 */
export function ProgressBar({ value, tone = 'primary', label, className }: ProgressBarProps): ReactElement {
  const clamped = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
  const percent = Math.round(clamped * 100)

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={['ui-progress', `ui-progress-${tone}`, className].filter(Boolean).join(' ')}
    >
      <div className="ui-progress-fill" style={{ width: `${percent}%` }} />
    </div>
  )
}
