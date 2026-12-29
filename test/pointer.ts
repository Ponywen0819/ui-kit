import { fireEvent } from '@testing-library/react'
import { onTestFinished } from 'vitest'

interface Point {
  clientX?: number
  clientY?: number
}

export function drag(target: Element, [start, ...moves]: [Point, ...Point[]]) {
  const pointer = { pointerId: 1, isPrimary: true }
  fireEvent.pointerDown(target, { ...pointer, ...start })
  for (const point of moves) fireEvent.pointerMove(target, { ...pointer, ...point })
  fireEvent.pointerUp(target, { ...pointer, ...(moves.at(-1) ?? start) })
}

export function stubPointerCapture(capture: (pointerId: number) => void) {
  const original = Element.prototype.setPointerCapture
  Element.prototype.setPointerCapture = capture
  onTestFinished(() => {
    Element.prototype.setPointerCapture = original
  })
}

export function failPointerCapture(): unknown[] {
  const uncaughtErrors: unknown[] = []
  const collect = (event: ErrorEvent) => {
    uncaughtErrors.push(event.error)
    event.preventDefault()
  }
  window.addEventListener('error', collect)
  onTestFinished(() => window.removeEventListener('error', collect))
  stubPointerCapture(() => {
    throw new DOMException('No active pointer with the given id is found.', 'NotFoundError')
  })
  return uncaughtErrors
}
