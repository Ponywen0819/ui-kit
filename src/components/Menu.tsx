import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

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
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([])
  const pendingFocusRef = useRef<'first' | 'last' | null>(null)

  useEffect(() => {
    if (!open) return

    const pending = pendingFocusRef.current
    pendingFocusRef.current = null
    if (pending === 'last') {
      itemsRef.current[items.length - 1]?.focus()
    } else if (pending === 'first') {
      itemsRef.current[0]?.focus()
    }

    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, items.length])

  const openMenu = (target: 'first' | 'last') => {
    pendingFocusRef.current = target
    setOpen(true)
  }

  const handleTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      openMenu('first')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      openMenu('last')
    }
  }

  const handleMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const count = items.length
    if (count === 0) return

    const activeIdx = itemsRef.current.findIndex((el) => el === document.activeElement)
    const current = activeIdx >= 0 ? activeIdx : 0

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      itemsRef.current[(current + 1) % count]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      itemsRef.current[(current - 1 + count) % count]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      itemsRef.current[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      itemsRef.current[count - 1]?.focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (e.key === 'Tab') {
      // 不攔預設行為，讓焦點自然離開並收起選單
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className={['ui-menu-wrap', className].filter(Boolean).join(' ')}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={buttonClassName}
        title={title}
        onClick={() => {
          if (open) setOpen(false)
          else openMenu('first')
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        {children}
      </button>
      {open && (
        <div
          role="menu"
          id={menuId}
          aria-label={label}
          className={['ui-menu', `ui-menu-${align}`].join(' ')}
          onKeyDown={handleMenuKeyDown}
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
              className={['ui-menu-item', item.tone === 'danger' && 'ui-menu-item-danger'].filter(Boolean).join(' ')}
              onClick={() => {
                setOpen(false)
                triggerRef.current?.focus()
                item.onSelect()
              }}
            >
              <span>{item.label}</span>
              {item.shortcut && <kbd aria-hidden="true">{item.shortcut}</kbd>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
