import { useEffect, useRef, type ReactElement, type ReactNode } from 'react'
import { classNames } from '../internal/markup.js'
import { InsideSwipeRowContext } from './List.js'
import { useSwipe, type SwipeSide } from './useSwipe.js'

export type SwipeTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

export interface SwipeAction {
  label: string
  tone?: SwipeTone
  onTrigger: () => void
  /** 一路滑超過 180px 時直接觸發並收合 */
  fullSwipe?: boolean
}

export interface SwipeRowProps {
  start?: SwipeAction
  end?: SwipeAction
  children?: ReactNode
  className?: string
}

/** 可左右滑出動作按鈕的列表列（<li>）。 */
export function SwipeRow({ start, end, children, className }: SwipeRowProps): ReactElement {
  const { openSide, offset, dragging, contentHandlers, triggerAndClose } = useSwipe({ start, end })

  return (
    <li className={classNames('ui-swipe', className)} data-open={openSide ?? undefined}>
      {start && (
        <SwipeActionPanel side="start" action={start} open={openSide === 'start'} onTrigger={triggerAndClose} />
      )}
      {end && <SwipeActionPanel side="end" action={end} open={openSide === 'end'} onTrigger={triggerAndClose} />}
      <div
        className="ui-swipe-content"
        style={{
          transform: offset !== 0 ? `translateX(${offset}px)` : undefined,
          transition: dragging ? 'none' : undefined,
        }}
        {...contentHandlers}
      >
        <InsideSwipeRowContext.Provider value={true}>{children}</InsideSwipeRowContext.Provider>
      </div>
    </li>
  )
}

interface SwipeActionPanelProps {
  side: SwipeSide
  action: SwipeAction
  open: boolean
  onTrigger: (action: SwipeAction) => void
}

function SwipeActionPanel({ side, action, open, onTrigger }: SwipeActionPanelProps): ReactElement {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    panelRef.current?.toggleAttribute('inert', !open)
  }, [open])

  return (
    <div ref={panelRef} className={`ui-swipe-actions ui-swipe-actions-${side}`} aria-hidden={!open || undefined}>
      <button
        type="button"
        tabIndex={open ? undefined : -1}
        className={`ui-swipe-action ui-swipe-${action.tone ?? 'neutral'}`}
        onClick={() => onTrigger(action)}
      >
        {action.label}
      </button>
    </div>
  )
}
