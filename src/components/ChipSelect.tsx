import type { ReactElement } from 'react'

export interface ChipOption<V extends string = string> {
  value: V
  label: string
}

export interface ChipSelectProps<V extends string = string> {
  label: string
  options: readonly ChipOption<V>[]
  selected: readonly V[]
  onToggle: (value: V) => void
  hinted?: readonly V[]
  hintLabel?: string
  className?: string
}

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
    <div className={['ui-chip-select', className].filter(Boolean).join(' ')} role="group" aria-label={label}>
      {options.map((opt) => {
        const isSelected = selected.includes(opt.value)
        const isHinted = hinted?.includes(opt.value) ?? false
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={isSelected}
            className={['ui-chip', isHinted && 'ui-chip-hinted'].filter(Boolean).join(' ')}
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
