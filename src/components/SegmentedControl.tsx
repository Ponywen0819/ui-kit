import { useRef, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

export interface SegmentOption<T extends string = string> {
  value: T
  label: ReactNode
}

export interface SegmentedControlProps<T extends string = string> {
  value: T
  options: readonly SegmentOption<T>[]
  onChange: (value: T) => void
  /** radiogroup 的 aria-label */
  label: string
  className?: string
}

/** 分段切換器：radiogroup + roving tabindex，方向鍵／Home／End 可移動並直接選取。 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>): ReactElement {
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([])
  const selectedIndex = options.findIndex((opt) => opt.value === value)
  // 萬一目前值不在清單裡，讓第一個選項留在 Tab 順序，鍵盤仍進得去
  const tabIndexTarget = selectedIndex >= 0 ? selectedIndex : 0

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const count = options.length
    if (count === 0) return

    let nextIdx: number
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % count
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + count) % count
    } else if (e.key === 'Home') {
      nextIdx = 0
    } else if (e.key === 'End') {
      nextIdx = count - 1
    } else {
      return
    }

    e.preventDefault()
    const next = options[nextIdx]
    if (!next) return
    onChange(next.value)
    buttonsRef.current[nextIdx]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={['ui-segmented', className].filter(Boolean).join(' ')}>
      {options.map((opt, idx) => {
        const selected = opt.value === value
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonsRef.current[idx] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={idx === tabIndexTarget ? 0 : -1}
            className="ui-segmented-item"
            onClick={() => {
              if (!selected) onChange(opt.value)
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
