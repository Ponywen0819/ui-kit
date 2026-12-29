import { useRef, useState, type PointerEvent } from 'react'
import { capturePointerIfActive } from '../internal/pointer.js'

const DIRECTION_THRESHOLD = 8

interface HorizontalDrag {
  pointerId: number
  startX: number
  startY: number
  baseOffset: number
  axis: 'undecided' | 'x' | 'y'
}

interface HorizontalDragCallbacks {
  onPress: () => number
  onDrag: (offset: number) => void
  onDrop: (offset: number) => void
  onCancel: () => void
}

function detectAxis(dx: number, dy: number): HorizontalDrag['axis'] {
  if (Math.hypot(dx, dy) < DIRECTION_THRESHOLD) return 'undecided'
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
}

export function useHorizontalDrag({ onPress, onDrag, onDrop, onCancel }: HorizontalDragCallbacks) {
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<HorizontalDrag | null>(null)

  const onPointerDown = (e: PointerEvent) => {
    if (e.isPrimary === false || e.button > 0) return
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset: onPress(),
      axis: 'undecided',
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.startX
    if (drag.axis === 'undecided') {
      drag.axis = detectAxis(dx, e.clientY - drag.startY)
      if (drag.axis === 'x') {
        setDragging(true)
        capturePointerIfActive(e.currentTarget, e.pointerId)
      }
    }
    if (drag.axis === 'x') onDrag(drag.baseOffset + dx)
  }

  const endDrag = (e: PointerEvent): HorizontalDrag | null => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return null
    dragRef.current = null
    setDragging(false)
    return drag.axis === 'x' ? drag : null
  }

  const onPointerUp = (e: PointerEvent) => {
    const drag = endDrag(e)
    if (drag) onDrop(drag.baseOffset + (e.clientX - drag.startX))
  }

  const onPointerCancel = (e: PointerEvent) => {
    if (endDrag(e)) onCancel()
  }

  return { dragging, dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } }
}
