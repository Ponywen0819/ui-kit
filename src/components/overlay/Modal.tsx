import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface StackEntry {
  container: HTMLElement
  onEscape: () => void
}

// 模組層級 stack：多層 overlay 疊加時，Esc 與 Tab 只給最上層，且上層會把下層也設成 inert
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
  /** 退場動畫中：立刻停用 modal 行為（還原焦點與兄弟 inert），並讓容器本身 inert／aria-hidden */
  closing?: boolean
  /** 套在覆蓋層容器上的 class（控制置底或置中排版） */
  layerClassName?: string
  /** 套在 dialog 外層包裝上的 class（例如 .ui-sheet、.ui-dialog） */
  wrapperClassName?: string
  /** 套在 role="dialog" 元素本身的 class */
  panelClassName?: string
  /** 若需在外層包裝掛載樣式或事件（例如 Sheet 拖曳），用 renderWrapper 自訂 */
  renderWrapper?: (dialogNode: ReactElement) => ReactElement
  children: ReactNode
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

  // 掛載／卸載獨立 portal 容器：退場期間仍保留，直到 Modal 真正卸載才移除
  useEffect(() => {
    if (!container) return
    document.body.appendChild(container)
    return () => {
      container.remove()
    }
  }, [container])

  // modal 行為（inert 兄弟、stack、焦點鎖定與還原）：closing 切換為 true 時立刻清掉並還原焦點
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

    // 只記錄自己這層設上的 inert，關閉時也只還原這些，多層疊加才不會提早解開底層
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

    // 開啟後移焦點：[data-autofocus] 優先，其次第一個可聚焦元素，否則 dialog 本身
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
      // 先解除 inert 再還原焦點，瀏覽器才允許把焦點移回原本的元素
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
