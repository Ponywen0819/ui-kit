import type { ReactElement, ReactNode } from 'react'
import { toPercent } from '../internal/markup.js'

export interface TabsProps {
  /** nav 的名稱（aria-label） */
  label: string
  /** 連結；目前頁要有 aria-current="page"（react-router 的 NavLink 會自動設） */
  children: ReactNode
}

/** 頁內分頁籤：每一籤是一個網址。不換網址的切換用 SegmentedControl。 */
export function Tabs({ label, children }: TabsProps): ReactElement {
  return (
    <nav className="ui-tabs" aria-label={label}>
      {children}
    </nav>
  )
}

export interface MeterProps {
  /** 0–1；null＝沒有資料，顯示「—」 */
  value: number | null
}

/** 比例條加百分比，放在資料表裡比較多列。進度用 ProgressBar。 */
export function Meter({ value }: MeterProps): ReactElement {
  if (value == null || Number.isNaN(value)) return <>—</>
  const percent = toPercent(value)
  return (
    <span className="ui-meter">
      <span className="ui-meter-track" aria-hidden="true">
        <span className="ui-meter-fill" style={{ width: `${percent}%` }} />
      </span>
      <span className="ui-meter-text">{percent}%</span>
    </span>
  )
}
