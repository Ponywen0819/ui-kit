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
  /** 退場動畫中：立刻停用 modal 行為（還原焦點與兄弟 inert），並讓容器本身 inert／aria-hidden */
  closing?: boolean
  /** 套在覆蓋層容器上的 class（控制置底或置中排版） */
  layerClassName?: string
  /** 套在 role="dialog" 元素本身的 class */
  panelClassName?: string
  /** 若需在外層包裝掛載樣式或事件（例如 Sheet 拖曳），用 renderWrapper 自訂 */
  renderWrapper?: (dialogNode: ReactElement) => ReactElement
  children: ReactNode
}

function createContainer(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null
  const container = document.createElement('div')
  container.className = 'ui-overlay-root'
  return container
}

/**
 * 所有 modal overlay 的共用基礎：
 * - createPortal 到 document.body 下獨立容器
 * - 開啟時把其他直屬子元素設 inert（帶 data-ui-overlay-keep 的 toast 除外）
 * - 焦點自動移入 [data-autofocus] 或第一個可聚焦元素，Tab 在內循環，關閉時還原焦點
 * - Esc 與點背景只通知最上層
 */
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
