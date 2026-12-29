import type { ReactElement } from 'react'
import { classNames } from '../internal/markup.js'

export interface ChipOption<V extends string = string> {
  value: V
  label: string
}

export interface ChipSelectProps<V extends string = string> {
  /** 群組的 aria-label */
  label: string
  options: readonly ChipOption<V>[]
  selected: readonly V[]
  onToggle: (value: V) => void
  /** 需要顯示提醒圓點的項目（例如即將到期的保養項） */
  hinted?: readonly V[]
  /** 提醒圓點的 aria-label */
  hintLabel?: string
  className?: string
}

/** 多選膠囊按鈕群組：每顆用 aria-pressed 表示選取狀態，可標示提醒點。 */
export function ChipSelect<V extends string>({
  label,
  options,
  selected,
  onToggle,
  hinted,
  hintLabel,
  className,
}: ChipSelectProps<V>): ReactElement {
  return (
    <div className={classNames('ui-chip-select', className)} role="group" aria-label={label}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt.value)
        const isHinted = hinted?.includes(opt.value) ?? false
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={isSelected}
            className={classNames('ui-chip', isHinted && 'ui-chip-hinted')}
            onClick={() => onToggle(opt.value)}
          >
            <span>{opt.label}</span>
            {isHinted && <span className="ui-chip-dot" role="img" aria-label={hintLabel} />}
          </button>
        )
      })}
    </div>
  )
}
