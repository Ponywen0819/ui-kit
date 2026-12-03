import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode } from 'react'
import { InsideSwipeRowContext } from './List.js'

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

const ACTION_WIDTH = 88
const DIRECTION_THRESHOLD = 8
const OPEN_THRESHOLD = 40
const FULL_SWIPE_THRESHOLD = 180

// 同一時間只允許一列滑開，記錄目前開著那一列的收合函式
let openRowClose: (() => void) | null = null

interface SwipeDragState {
  pointerId: number
  startX: number
  startY: number
  baseOffset: number
  axis: 'none' | 'x' | 'y'
}

function dampOffset(raw: number): number {
  const abs = Math.abs(raw)
  if (abs <= ACTION_WIDTH) return raw
  return Math.sign(raw) * (ACTION_WIDTH + (abs - ACTION_WIDTH) * 0.35)
}

/** 可左右滑出動作按鈕的列表列（<li>）。 */
export function SwipeRow({ start, end, children, className }: SwipeRowProps): ReactElement {
  const [openSide, setOpenSide] = useState<'start' | 'end' | null>(null)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)

  const dragRef = useRef<SwipeDragState | null>(null)
  const swallowClickRef = useRef(false)
  const startActionsRef = useRef<HTMLDivElement>(null)
  const endActionsRef = useRef<HTMLDivElement>(null)

  const hasStart = Boolean(start)
  const hasEnd = Boolean(end)

  // React 18 不支援 JSX 的 inert prop，改由 effect 直接操作 DOM 屬性
  useEffect(() => {
    const syncInert = (el: HTMLDivElement | null, active: boolean) => {
      if (!el) return
      if (active) el.removeAttribute('inert')
      else el.setAttribute('inert', '')
    }
    if (hasStart) syncInert(startActionsRef.current, openSide === 'start')
    if (hasEnd) syncInert(endActionsRef.current, openSide === 'end')
  }, [openSide, hasStart, hasEnd])

  const closeSelf = useCallback(() => {
    setOpenSide(null)
    setOffset(0)
  }, [])

  const close = () => {
    if (openRowClose === closeSelf) openRowClose = null
    closeSelf()
  }

  const open = (side: 'start' | 'end') => {
    if (openRowClose && openRowClose !== closeSelf) openRowClose()
    openRowClose = closeSelf
    setOpenSide(side)
    setOffset(side === 'start' ? ACTION_WIDTH : -ACTION_WIDTH)
  }

  useEffect(() => {
    return () => {
      if (openRowClose === closeSelf) openRowClose = null
    }
  }, [closeSelf])

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.isPrimary === false || e.button > 0) return
    if (openRowClose && openRowClose !== closeSelf) {
      openRowClose()
      openRowClose = null
    }
    swallowClickRef.current = false
    const baseOffset = openSide === 'start' ? ACTION_WIDTH : openSide === 'end' ? -ACTION_WIDTH : 0
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset,
      axis: 'none',
    }
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId || drag.axis === 'y') return

    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY

    if (drag.axis === 'none') {
      if (Math.hypot(dx, dy) < DIRECTION_THRESHOLD) return
      if (Math.abs(dx) > Math.abs(dy)) {
        drag.axis = 'x'
        setDragging(true)
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId)
        } catch {
          /* 指標已失效（如 pointercancel 後）：不 capture 也能繼續拖 */
        }
      } else {
        drag.axis = 'y'
        return
      }
    }

    let raw = drag.baseOffset + dx
    if (raw > 0 && !start) raw = 0
    if (raw < 0 && !end) raw = 0
    setOffset(dampOffset(raw))
  }

  const finishDrag = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null
    setDragging(false)

    if (drag.axis !== 'x') return
    swallowClickRef.current = true

    if (cancelled) {
      setOffset(openSide === 'start' ? ACTION_WIDTH : openSide === 'end' ? -ACTION_WIDTH : 0)
      return
    }

    const raw = drag.baseOffset + (e.clientX - drag.startX)
    if (raw > 0 && start) {
      if (start.fullSwipe && raw >= FULL_SWIPE_THRESHOLD) {
        close()
        start.onTrigger()
      } else if (raw >= OPEN_THRESHOLD) {
        open('start')
      } else {
        close()
      }
    } else if (raw < 0 && end) {
      if (end.fullSwipe && Math.abs(raw) >= FULL_SWIPE_THRESHOLD) {
        close()
        end.onTrigger()
      } else if (Math.abs(raw) >= OPEN_THRESHOLD) {
        open('end')
      } else {
        close()
      }
    } else {
      close()
    }
  }

  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (swallowClickRef.current) {
      swallowClickRef.current = false
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (openSide !== null) {
      close()
      e.preventDefault()
      e.stopPropagation()
    }
  }

  return (
    <li
      className={['ui-swipe', className].filter(Boolean).join(' ')}
      data-open={openSide ?? undefined}
    >
      {start && (
        <div
          ref={startActionsRef}
          className="ui-swipe-actions ui-swipe-actions-start"
          aria-hidden={openSide !== 'start' || undefined}
        >
          <button
            type="button"
            tabIndex={openSide === 'start' ? undefined : -1}
            className={`ui-swipe-action ui-swipe-${start.tone ?? 'neutral'}`}
            onClick={() => {
              swallowClickRef.current = false
              start.onTrigger()
              close()
            }}
          >
            {start.label}
          </button>
        </div>
      )}
      {end && (
        <div
          ref={endActionsRef}
          className="ui-swipe-actions ui-swipe-actions-end"
          aria-hidden={openSide !== 'end' || undefined}
        >
          <button
            type="button"
            tabIndex={openSide === 'end' ? undefined : -1}
            className={`ui-swipe-action ui-swipe-${end.tone ?? 'neutral'}`}
            onClick={() => {
              swallowClickRef.current = false
              end.onTrigger()
              close()
            }}
          >
            {end.label}
          </button>
        </div>
      )}
      <div
        className="ui-swipe-content"
        style={{
          transform: offset !== 0 ? `translateX(${offset}px)` : undefined,
          transition: dragging ? 'none' : undefined,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, false)}
        onPointerCancel={(e) => finishDrag(e, true)}
        onClickCapture={handleClickCapture}
      >
        <InsideSwipeRowContext.Provider value={true}>{children}</InsideSwipeRowContext.Provider>
      </div>
    </li>
  )
}
