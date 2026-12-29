import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { classNames } from '../../internal/markup.js'

export type ToastTone = 'success' | 'warning' | 'danger'

export interface ToastOptions {
  message: string
  tone?: ToastTone
  /** 自動消失毫秒數，預設 2000；傳 0 表示不自動消失 */
  duration?: number
  position?: 'top' | 'bottom'
  action?: { label: string; onClick: () => void }
}

type ToastPosition = NonNullable<ToastOptions['position']>

interface ToastItem extends ToastOptions {
  id: number
  duration: number
  position: ToastPosition
}

const MAX_TOASTS_PER_POSITION = 3
const DEFAULT_DURATION_MS = 2000

function addWithinLimit(toasts: ToastItem[], added: ToastItem): ToastItem[] {
  const samePosition = toasts.filter((item) => item.position === added.position)
  const excess = samePosition.length + 1 - MAX_TOASTS_PER_POSITION
  const evicted = samePosition.slice(0, Math.max(0, excess))
  return [...toasts.filter((item) => !evicted.includes(item)), added]
}

export function useToastQueue() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextIdRef = useRef(1)

  const toast = useCallback((input: string | ToastOptions) => {
    const options = typeof input === 'string' ? { message: input } : input
    const item: ToastItem = {
      ...options,
      id: nextIdRef.current++,
      duration: options.duration ?? DEFAULT_DURATION_MS,
      position: options.position ?? 'bottom',
    }
    setToasts((previous) => addWithinLimit(previous, item))
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((item) => item.id !== id))
  }, [])

  return { toasts, toast, dismissToast }
}

interface ToastStackProps {
  position: ToastPosition
  toasts: ToastItem[]
  onDismiss: (id: number) => void
}

export function ToastStack({ position, toasts, onDismiss }: ToastStackProps): ReactElement | null {
  const visible = toasts.filter((item) => item.position === position)
  if (visible.length === 0) return null
  return createPortal(
    <div className={`ui-toast-stack ui-toast-${position}`} data-ui-overlay-keep="">
      {visible.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={onDismiss} />
      ))}
    </div>,
    document.body,
  )
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }): ReactElement {
  const { id, message, tone, duration, action } = item

  useEffect(() => {
    if (!(duration > 0)) return
    const timer = setTimeout(() => onDismiss(id), duration)
    return () => clearTimeout(timer)
  }, [id, duration, onDismiss])

  return (
    <div className={classNames('ui-toast', tone && `ui-toast-${tone}`)}>
      <div role={tone === 'danger' ? 'alert' : 'status'}>{message}</div>
      {action && (
        <button
          type="button"
          className="ui-toast-action"
          onClick={() => {
            action.onClick()
            onDismiss(id)
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
