import { useRef, useState, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { classNames } from '../../internal/markup.js'
import { useModalBehavior } from './useModalBehavior.js'

export interface ModalProps {
  role?: 'dialog' | 'alertdialog'
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  onRequestClose: () => void
  closing?: boolean
  layerClassName?: string
  panelClassName?: string
  renderWrapper?: (dialogNode: ReactElement) => ReactElement
  children: ReactNode
}

function createContainer(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null
  const container = document.createElement('div')
  container.className = 'ui-overlay-root'
  return container
}

export function Modal({
  role = 'dialog',
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  onRequestClose,
  closing = false,
  layerClassName,
  panelClassName,
  renderWrapper = (dialogNode) => dialogNode,
  children,
}: ModalProps): ReactElement | null {
  const [container] = useState(createContainer)
  const dialogRef = useRef<HTMLDivElement>(null)
  useModalBehavior({ container, dialogRef, closing, onRequestClose })

  if (!container) return null

  return createPortal(
    <div className={classNames('ui-overlay-layer', layerClassName)} data-state={closing ? 'closing' : 'open'}>
      <div className="ui-backdrop" onClick={closing ? undefined : onRequestClose} />
      {renderWrapper(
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
        </div>,
      )}
    </div>,
    container,
  )
}
