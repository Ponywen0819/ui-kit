import { useEffect, useRef, type RefObject } from 'react'
import { focusInitial, keepTabInside } from './focus.js'

const modalStack: HTMLElement[] = []

function makeSiblingsInert(container: HTMLElement): () => void {
  const siblings = [...document.body.children].filter(
    (el) =>
      el instanceof HTMLElement &&
      el !== container &&
      !el.hasAttribute('data-ui-overlay-keep') &&
      !el.hasAttribute('inert'),
  )
  for (const el of siblings) el.setAttribute('inert', '')
  return () => {
    for (const el of siblings) el.removeAttribute('inert')
  }
}

function pushToStack(container: HTMLElement): () => void {
  modalStack.push(container)
  return () => {
    modalStack.splice(modalStack.indexOf(container), 1)
  }
}

interface ModalBehaviorOptions {
  container: HTMLElement | null
  dialogRef: RefObject<HTMLElement | null>
  closing: boolean
  onRequestClose: () => void
}

export function useModalBehavior({ container, dialogRef, closing, onRequestClose }: ModalBehaviorOptions): void {
  const requestCloseRef = useRef(onRequestClose)

  useEffect(() => {
    requestCloseRef.current = onRequestClose
  }, [onRequestClose])

  useEffect(() => {
    if (!container) return
    document.body.appendChild(container)
    return () => container.remove()
  }, [container])

  useEffect(() => {
    if (!container || !closing) return
    container.setAttribute('inert', '')
    container.setAttribute('aria-hidden', 'true')
    return () => {
      container.removeAttribute('inert')
      container.removeAttribute('aria-hidden')
    }
  }, [container, closing])

  useEffect(() => {
    if (!container || closing) return
    const previousFocus = document.activeElement
    const restoreSiblings = makeSiblingsInert(container)
    const removeFromStack = pushToStack(container)
    if (dialogRef.current) focusInitial(dialogRef.current)

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalStack.at(-1) !== container) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        requestCloseRef.current()
      } else if (e.key === 'Tab' && dialogRef.current) {
        keepTabInside(e, dialogRef.current)
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      removeFromStack()
      restoreSiblings()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [container, dialogRef, closing])
}
