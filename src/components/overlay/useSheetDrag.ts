import { useRef, useState, type PointerEvent } from 'react'
import { capturePointerIfActive } from '../../internal/pointer.js'
import type { SheetDetent } from './Sheet.js'

const DRAG_THRESHOLD = 6
const CLOSE_DISTANCE = 120
const DETENT_DISTANCE = 60
const DRAG_HANDLE_SELECTOR = '.ui-sheet-handle, [data-sheet-drag]'

interface SheetDrag {
  pointerId: number
  startY: number
  moved: boolean
  handle: Element
}

interface SheetDragOptions {
  enabled: boolean
  detent: SheetDetent
  onDetentChange?: (detent: SheetDetent) => void
  requestClose: () => Promise<boolean>
}

export function useSheetDrag({ enabled, detent, onDetentChange, requestClose }: SheetDragOptions) {
  const [dragY, setDragY] = useState(0)
  const dragRef = useRef<SheetDrag | null>(null)
  const suppressClickRef = useRef(false)

  const resetDrag = () => setDragY(0)

  const suppressClickAfterDrag = () => {
    suppressClickRef.current = true
    setTimeout(() => {
      suppressClickRef.current = false
    }, 0)
  }

  const onPointerDown = (e: PointerEvent) => {
    const handle = enabled && e.target instanceof Element && e.target.closest(DRAG_HANDLE_SELECTOR)
    if (handle) dragRef.current = { pointerId: e.pointerId, startY: e.clientY, moved: false, handle }
  }

  const onPointerMove = (e: PointerEvent) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const distance = e.clientY - drag.startY
    if (!drag.moved) {
      if (Math.abs(distance) <= DRAG_THRESHOLD) return
      drag.moved = true
      capturePointerIfActive(drag.handle, e.pointerId)
    }
    setDragY(distance)
  }

  const endDrag = (e: PointerEvent): SheetDrag | null => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return null
    dragRef.current = null
    if (!drag.moved) {
      resetDrag()
      return null
    }
    suppressClickAfterDrag()
    return drag
  }

  const closeOrSpringBack = async () => {
    const closed = await requestClose()
    if (!closed) resetDrag()
  }

  const onPointerUp = (e: PointerEvent) => {
    const drag = endDrag(e)
    if (!drag) return
    const distance = e.clientY - drag.startY
    if (detent === 'large' && distance > CLOSE_DISTANCE) return void closeOrSpringBack()
    resetDrag()
    if (detent === 'large' && distance < -DETENT_DISTANCE) onDetentChange?.('full')
    if (detent === 'full' && distance > DETENT_DISTANCE) onDetentChange?.('large')
  }

  const onPointerCancel = (e: PointerEvent) => {
    if (endDrag(e)) resetDrag()
  }

  const onHandleClick = () => {
    if (!suppressClickRef.current) onDetentChange?.(detent === 'large' ? 'full' : 'large')
    suppressClickRef.current = false
  }

  return { dragY, resetDrag, onHandleClick, dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } }
}
