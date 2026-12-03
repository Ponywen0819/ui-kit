import { useEffect, useRef, useState, type PointerEvent, type ReactElement, type ReactNode } from 'react'
import { Modal } from './Modal.js'

export type SheetDetent = 'large' | 'full'

export interface SheetProps {
  open: boolean
  /** 使用者要求關閉且 canClose 通過後呼叫；由父層把 open 改為 false */
  onClose: () => void
  /** 關閉前詢問（Esc、點背景、往下拖關閉）；回傳 false 就不關 */
  canClose?: () => boolean | Promise<boolean>
  label?: string
  labelledBy?: string
  presentation?: 'sheet' | 'dialog'
  detent?: SheetDetent
  onDetentChange?: (detent: SheetDetent) => void
  className?: string
  children?: ReactNode
}

interface DragState {
  pointerId: number
  startY: number
  moved: boolean
  target: Element
}

const DRAG_THRESHOLD = 6
const EXIT_FALLBACK_MS = 320

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/** 手機 bottom sheet／桌面置中對話框；sheet 模式支援把手點擊與拖曳切換高度或關閉。 */
export function Sheet({
  open,
  onClose,
  canClose,
  label,
  labelledBy,
  presentation = 'sheet',
  detent = 'large',
  onDetentChange,
  className,
  children,
}: SheetProps): ReactElement | null {
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>(() => (open ? 'open' : 'closed'))
  const [prevOpen, setPrevOpen] = useState(open)
  const [dragY, setDragY] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const suppressClickRef = useRef(false)
  const closingRef = useRef(false)

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setPhase('open')
      setDragY(0)
    } else if (phase === 'open') {
      setPhase(prefersReducedMotion() ? 'closed' : 'closing')
    }
  }

  // 退場結束：聽外層自己的 animationend（忽略子元素冒泡），並以保險計時器兜底
  useEffect(() => {
    if (phase !== 'closing') return
    const el = wrapperRef.current
    const finish = () => {
      setPhase('closed')
      setDragY(0)
    }
    const onAnimEnd = (e: Event) => {
      if (e.target === el) finish()
    }
    el?.addEventListener('animationend', onAnimEnd)
    const timer = setTimeout(finish, EXIT_FALLBACK_MS)
    return () => {
      el?.removeEventListener('animationend', onAnimEnd)
      clearTimeout(timer)
    }
  }, [phase])

  const requestClose = async (): Promise<boolean> => {
    if (closingRef.current) return false
    closingRef.current = true
    try {
      const ok = canClose ? await canClose() : true
      if (ok) onClose()
      return ok
    } finally {
      closingRef.current = false
    }
  }

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (presentation !== 'sheet') return
    const handle = e.target instanceof Element ? e.target.closest('.ui-sheet-handle, [data-sheet-drag]') : null
    if (!handle) return
    // 只記錄起點，等真的拉動超過門檻才 capture，避免搶走可拖曳區內按鈕的 click
    dragRef.current = { pointerId: e.pointerId, startY: e.clientY, moved: false, target: handle }
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dy = e.clientY - drag.startY
    if (!drag.moved) {
      if (Math.abs(dy) <= DRAG_THRESHOLD) return
      drag.moved = true
      try {
        drag.target.setPointerCapture?.(e.pointerId)
      } catch {
        /* 指標已失效（如 pointercancel 後）：不 capture 也能繼續拖 */
      }
    }
    setDragY(dy)
  }

  const finishDrag = (e: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null
    const dy = cancelled ? 0 : e.clientY - drag.startY

    if (drag.moved) {
      // 拖曳放開後瀏覽器可能接著派發 click，先抑制一次避免把把手多切一次
      suppressClickRef.current = true
      setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }
    if (cancelled || !drag.moved) {
      setDragY(0)
      return
    }

    if (detent === 'large' && dy > 120) {
      // 保留目前拖曳位移讓退場動畫從手放開處往下滑；若 canClose 拒絕再彈回
      void requestClose().then((ok) => {
        if (!ok) setDragY(0)
      })
      return
    }

    setDragY(0)
    if (detent === 'large' && dy < -60) {
      onDetentChange?.('full')
    } else if (detent === 'full' && dy > 60) {
      onDetentChange?.('large')
    }
  }

  if (phase === 'closed') return null

  const isClosing = phase === 'closing'
  const isSheet = presentation === 'sheet'
  const outerClass = isSheet
    ? ['ui-sheet', `ui-sheet-${detent}`, className].filter(Boolean).join(' ')
    : ['ui-dialog', className].filter(Boolean).join(' ')

  return (
    <Modal
      role="dialog"
      closing={isClosing}
      ariaLabel={label}
      ariaLabelledBy={labelledBy}
      onRequestClose={() => void requestClose()}
      layerClassName={isSheet ? 'ui-overlay-bottom' : 'ui-overlay-center'}
      panelClassName="ui-sheet-dialog"
      renderWrapper={(dialogNode) => (
        <div
          ref={wrapperRef}
          className={outerClass}
          data-state={isClosing ? 'closing' : 'open'}
          style={dragY !== 0 ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishDrag(e, false)}
          onPointerCancel={(e) => finishDrag(e, true)}
        >
          {dialogNode}
        </div>
      )}
    >
      {isSheet && (
        <button
          type="button"
          className="ui-sheet-handle"
          aria-label={detent === 'large' ? '展開' : '收合'}
          onClick={() => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false
              return
            }
            onDetentChange?.(detent === 'large' ? 'full' : 'large')
          }}
        >
          <span className="ui-sheet-handle-bar" aria-hidden="true" />
        </button>
      )}
      <div className="ui-sheet-body">{children}</div>
    </Modal>
  )
}
