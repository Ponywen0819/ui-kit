import { useRef, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { classNames } from '../internal/markup.js'
import { rovingIndex, type RovingKeys } from '../internal/rovingIndex.js'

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

const SEGMENT_KEYS: RovingKeys = { next: ['ArrowRight', 'ArrowDown'], previous: ['ArrowLeft', 'ArrowUp'] }

/** 分段切換器：radiogroup + roving tabindex，方向鍵／Home／End 可移動並直接選取。 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>): ReactElement {
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([])
  const tabbableIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  )

  const handleKeyDown = (e: KeyboardEvent, idx: number) => {
    const next = rovingIndex(e.key, idx, options.length, SEGMENT_KEYS)
    if (next === undefined) return
    e.preventDefault()
    onChange(options[next].value)
    buttonsRef.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={classNames('ui-segmented', className)}>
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
            tabIndex={idx === tabbableIndex ? 0 : -1}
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
