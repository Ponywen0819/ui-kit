import type { ReactElement, ReactNode } from 'react'

export interface TabsProps {
  label: string
  children: ReactNode
}

export function Tabs({ label, children }: TabsProps): ReactElement {
  return (
    <nav className="ui-tabs" aria-label={label}>
      {children}
    </nav>
  )
}

export interface MeterProps {
  value: number | null
}

export function Meter({ value }: MeterProps): ReactElement {
  if (value == null || Number.isNaN(value)) return <>—</>
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <span className="ui-meter">
      <span className="ui-meter-track" aria-hidden="true">
        <span className="ui-meter-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="ui-meter-text">{pct}%</span>
    </span>
  )
}
