import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface StackEntry {
  container: HTMLElement
  onEscape: () => void
}

const modalStack: StackEntry[] = []

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('hidden') && !el.closest('[hidden]'),
  )
}

export interface ModalProps {
  role?: 'dialog' | 'alertdialog'
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  onRequestClose: () => void
  closing?: boolean
  layerClassName?: string
  wrapperClassName?: string
  panelClassName?: string
  renderWrapper?: (dialogNode: ReactElement) => ReactElement
  children: ReactNode
}

export function Modal({
  role = 'dialog',
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  onRequestClose,
  closing = false,
  layerClassName,
  wrapperClassName,
  panelClassName,
  renderWrapper,
  children,
}: ModalProps): ReactElement | null {
  const [container] = useState<HTMLDivElement | null>(() => {
    if (typeof document === 'undefined') return null
    const el = document.createElement('div')
    el.className = 'ui-overlay-root'
    return el
  })
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onRequestClose)

  useEffect(() => {
    closeRef.current = onRequestClose
  }, [onRequestClose])

  useEffect(() => {
    if (!container) return
    document.body.appendChild(container)
    return () => {
      container.remove()
    }
  }, [container])

  useEffect(() => {
    if (!container) return

    if (closing) {
      container.setAttribute('inert', '')
      container.setAttribute('aria-hidden', 'true')
      return
    }

    container.removeAttribute('inert')
    container.removeAttribute('aria-hidden')

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const inerted: HTMLElement[] = []
    for (const child of Array.from(document.body.children)) {
      if (
        child instanceof HTMLElement &&
        child !== container &&
        !child.hasAttribute('data-ui-overlay-keep') &&
        !child.hasAttribute('inert')
      ) {
        child.setAttribute('inert', '')
        inerted.push(child)
      }
    }

    const entry: StackEntry = {
      container,
      onEscape: () => closeRef.current(),
    }
    modalStack.push(entry)

    const dialog = dialogRef.current
    if (dialog) {
      const auto = dialog.querySelector<HTMLElement>('[data-autofocus]')
      const target = auto ?? getFocusable(dialog)[0] ?? dialog
      target.focus()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalStack.at(-1) !== entry) return

      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        entry.onEscape()
        return
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusable(dialogRef.current)
        if (focusables.length === 0) {
          e.preventDefault()
          dialogRef.current.focus()
          return
        }
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement
        if (e.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            e.preventDefault()
            last?.focus()
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          e.preventDefault()
          first?.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      const idx = modalStack.indexOf(entry)
      if (idx >= 0) modalStack.splice(idx, 1)
      for (const el of inerted) el.removeAttribute('inert')
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [container, closing])

  if (!container) return null

  const dialogNode = (
    <div
      ref={dialogRef}
      role={role}
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      tabIndex={-1}
      className={panelClassName}
    >
      {children}
    </div>
  )

  const content = renderWrapper ? (
    renderWrapper(dialogNode)
  ) : wrapperClassName ? (
    <div className={wrapperClassName}>{dialogNode}</div>
  ) : (
    dialogNode
  )

  return createPortal(
    <div className={['ui-overlay-layer', layerClassName].filter(Boolean).join(' ')} data-state={closing ? 'closing' : 'open'}>
      <div
        className="ui-backdrop"
        onClick={(e) => {
          if (!closing && e.target === e.currentTarget) closeRef.current()
        }}
      />
      {content}
    </div>,
    container,
  )
}
