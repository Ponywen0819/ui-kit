import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { classNames } from '../internal/markup.js'
import { rovingIndex, type RovingKeys } from '../internal/rovingIndex.js'

export interface MenuItem {
  label: ReactNode
  onSelect: () => void
  shortcut?: string
  tone?: 'danger'
}

export interface MenuButtonProps {
  /** 選單的 aria-label */
  label: string
  items: readonly MenuItem[]
  /** 觸發按鈕的內容 */
  children: ReactNode
  buttonClassName?: string
  className?: string
  title?: string
  align?: 'start' | 'end'
}

type InitialFocus = 'first' | 'last'

const MENU_KEYS: RovingKeys = { next: ['ArrowDown'], previous: ['ArrowUp'] }
const OPENING_KEYS: Record<string, InitialFocus | undefined> = { ArrowDown: 'first', ArrowUp: 'last' }

function useOutsidePress(ref: RefObject<HTMLElement | null>, active: boolean, onPress: () => void): void {
  useEffect(() => {
    if (!active) return
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onPress()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [ref, active, onPress])
}

/** WAI-ARIA 下拉選單按鈕：支援方向鍵循環、Home／End、Esc 還焦點、Tab／點外面自動關閉。 */
export function MenuButton({
  label,
  items,
  children,
  buttonClassName,
  className,
  title,
  align = 'start',
}: MenuButtonProps): ReactElement {
  const [openedAt, setOpenedAt] = useState<InitialFocus | null>(null)
  const menuId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const open = openedAt !== null

  const close = useCallback(() => setOpenedAt(null), [])
  useOutsidePress(wrapRef, open, close)

  const closeAndRefocus = () => {
    close()
    triggerRef.current?.focus()
  }

  const handleTriggerKeyDown = (e: KeyboardEvent) => {
    const initialFocus = OPENING_KEYS[e.key]
    if (open || !initialFocus) return
    e.preventDefault()
    setOpenedAt(initialFocus)
  }

  return (
    <div ref={wrapRef} className={classNames('ui-menu-wrap', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={buttonClassName}
        title={title}
        onClick={() => setOpenedAt(open ? null : 'first')}
        onKeyDown={handleTriggerKeyDown}
      >
        {children}
      </button>
      {open && (
        <MenuPopup
          id={menuId}
          label={label}
          items={items}
          align={align}
          initialFocus={openedAt}
          onLeave={close}
          onDismiss={closeAndRefocus}
        />
      )}
    </div>
  )
}

interface MenuPopupProps extends Required<Pick<MenuButtonProps, 'label' | 'items' | 'align'>> {
  id: string
  initialFocus: InitialFocus
  onLeave: () => void
  onDismiss: () => void
}

function MenuPopup({ id, label, items, align, initialFocus, onLeave, onDismiss }: MenuPopupProps): ReactElement {
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    itemsRef.current.at(initialFocus === 'first' ? 0 : -1)?.focus()
  }, [initialFocus])

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab') return onLeave()
    if (e.key === 'Escape') {
      e.preventDefault()
      return onDismiss()
    }
    const focused = itemsRef.current.findIndex((el) => el === document.activeElement)
    const next = rovingIndex(e.key, Math.max(0, focused), items.length, MENU_KEYS)
    if (next === undefined) return
    e.preventDefault()
    itemsRef.current[next]?.focus()
  }

  return (
    <div
      role="menu"
      id={id}
      aria-label={label}
      className={classNames('ui-menu', `ui-menu-${align}`)}
      onKeyDown={handleKeyDown}
    >
      {items.map((item, idx) => (
        <button
          key={idx}
          ref={(el) => {
            itemsRef.current[idx] = el
          }}
          type="button"
          role="menuitem"
          tabIndex={-1}
          aria-keyshortcuts={item.shortcut}
          className={classNames('ui-menu-item', item.tone === 'danger' && 'ui-menu-item-danger')}
          onClick={() => {
            onDismiss()
            item.onSelect()
          }}
        >
          <span>{item.label}</span>
          {item.shortcut && <kbd aria-hidden="true">{item.shortcut}</kbd>}
        </button>
      ))}
    </div>
  )
}
