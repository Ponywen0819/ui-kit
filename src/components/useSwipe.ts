import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { SwipeAction } from './SwipeRow.js'
import { useHorizontalDrag } from './useHorizontalDrag.js'

export type SwipeSide = 'start' | 'end'

const ACTION_WIDTH = 88
const OPEN_THRESHOLD = 40
const FULL_SWIPE_THRESHOLD = 180
const OVERDRAG_RESISTANCE = 0.35

let closeOpenRow: (() => void) | null = null

function forgetOpenRow(closeRow: () => void): void {
  if (closeOpenRow === closeRow) closeOpenRow = null
}

function closeOtherRow(closeRow: () => void): void {
  if (closeOpenRow === closeRow) return
  closeOpenRow?.()
  closeOpenRow = null
}

function sideOf(offset: number): SwipeSide | null {
  if (offset === 0) return null
  return offset > 0 ? 'start' : 'end'
}

function restingOffset(side: SwipeSide | null): number {
  if (side === null) return 0
  return side === 'start' ? ACTION_WIDTH : -ACTION_WIDTH
}

function dampOffset(offset: number): number {
  const overdrag = Math.abs(offset) - ACTION_WIDTH
  return overdrag <= 0 ? offset : Math.sign(offset) * (ACTION_WIDTH + overdrag * OVERDRAG_RESISTANCE)
}

function useOpenSide() {
  const [openSide, setOpenSide] = useState<SwipeSide | null>(null)
  const [offset, setOffset] = useState(0)

  const settle = useCallback((side: SwipeSide | null) => {
    setOpenSide(side)
    setOffset(restingOffset(side))
  }, [])
  const closeRow = useCallback(() => settle(null), [settle])

  useEffect(() => () => forgetOpenRow(closeRow), [closeRow])

  const open = (side: SwipeSide) => {
    closeOtherRow(closeRow)
    closeOpenRow = closeRow
    settle(side)
  }

  const close = () => {
    forgetOpenRow(closeRow)
    closeRow()
  }

  return { openSide, offset, setOffset, open, close, closeOthers: () => closeOtherRow(closeRow) }
}

export function useSwipe(actions: Partial<Record<SwipeSide, SwipeAction>>) {
  const { openSide, offset, setOffset, open, close, closeOthers } = useOpenSide()
  const swallowClickRef = useRef(false)

  const { dragging, dragHandlers } = useHorizontalDrag({
    onPress: () => {
      closeOthers()
      swallowClickRef.current = false
      return restingOffset(openSide)
    },
    onDrag: (target) => {
      const side = sideOf(target)
      setOffset(side && actions[side] ? dampOffset(target) : 0)
    },
    onDrop: (target) => {
      swallowClickRef.current = true
      const distance = Math.abs(target)
      const side = sideOf(target)
      const action = side && actions[side]
      if (!action || distance < OPEN_THRESHOLD) return close()
      if (!action.fullSwipe || distance < FULL_SWIPE_THRESHOLD) return open(side)
      close()
      action.onTrigger()
    },
    onCancel: () => {
      swallowClickRef.current = true
      setOffset(restingOffset(openSide))
    },
  })

  const onClickCapture = (e: MouseEvent) => {
    const endsDrag = swallowClickRef.current
    if (!endsDrag && openSide === null) return
    swallowClickRef.current = false
    if (!endsDrag) close()
    e.preventDefault()
    e.stopPropagation()
  }

  const triggerAndClose = (action: SwipeAction) => {
    swallowClickRef.current = false
    action.onTrigger()
    close()
  }

  return { openSide, offset, dragging, contentHandlers: { ...dragHandlers, onClickCapture }, triggerAndClose }
}
