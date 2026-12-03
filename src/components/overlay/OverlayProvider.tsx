import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Button } from '../Button.js'
import { Modal } from './Modal.js'

export type ToastTone = 'success' | 'warning' | 'danger'

export interface ToastOptions {
  message: string
  tone?: ToastTone
  /** 自動消失毫秒數，預設 2000；傳 0 表示不自動消失 */
  duration?: number
  position?: 'top' | 'bottom'
  action?: { label: string; onClick: () => void }
}

export interface ActionSheetButton {
  text: string
  role?: 'destructive' | 'cancel'
  handler?: () => void
}

export interface ActionSheetOptions {
  header?: string
  subHeader?: string
  buttons: ActionSheetButton[]
}

export interface ConfirmOptions {
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  destructive?: boolean
}

interface ToastItem {
  id: number
  message: string
  tone?: ToastTone
  position: 'top' | 'bottom'
  action?: { label: string; onClick: () => void }
}

interface ActionSheetRequest {
  opts: ActionSheetOptions
  resolve: (button: ActionSheetButton | null) => void
}

interface ConfirmRequest {
  opts: ConfirmOptions
  resolve: (confirmed: boolean) => void
}

interface OverlayContextValue {
  toast: (opts: string | ToastOptions) => void
  presentActionSheet: (opts: ActionSheetOptions) => Promise<ActionSheetButton | null>
  confirm: (opts: ConfirmOptions) => Promise<boolean>
}

const OverlayContext = createContext<OverlayContextValue | null>(null)

const MAX_TOASTS_PER_POSITION = 3

/** 掛在 App 最外層，提供 toast、action sheet、confirm 的容器與 hook。 */
export function OverlayProvider({ children }: { children: ReactNode }): ReactElement {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [actionSheet, setActionSheet] = useState<ActionSheetRequest | null>(null)
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null)

  const nextIdRef = useRef(1)
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id)
    if (timer !== undefined) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (input: string | ToastOptions) => {
      const opts = typeof input === 'string' ? { message: input } : input
      const id = nextIdRef.current++
      const position = opts.position ?? 'bottom'
      const duration = opts.duration ?? 2000

      setToasts((prev) => {
        const samePos = prev.filter((item) => item.position === position)
        let next = prev
        // 同一位置最多 3 則：超過時先拿掉最舊的並清掉計時器
        if (samePos.length >= MAX_TOASTS_PER_POSITION) {
          const dropCount = samePos.length - MAX_TOASTS_PER_POSITION + 1
          const droppedIds = new Set(samePos.slice(0, dropCount).map((item) => item.id))
          for (const dropId of droppedIds) {
            const timer = timersRef.current.get(dropId)
            if (timer !== undefined) {
              clearTimeout(timer)
              timersRef.current.delete(dropId)
            }
          }
          next = prev.filter((item) => !droppedIds.has(item.id))
        }
        return [...next, { id, message: opts.message, tone: opts.tone, position, action: opts.action }]
      })

      if (duration > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id)
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }, duration)
        timersRef.current.set(id, timer)
      }
    },
    [],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  const presentActionSheet = useCallback((opts: ActionSheetOptions) => {
    return new Promise<ActionSheetButton | null>((resolve) => {
      setActionSheet((prev) => {
        prev?.resolve(null)
        return { opts, resolve }
      })
    })
  }, [])

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmReq((prev) => {
        prev?.resolve(false)
        return { opts, resolve }
      })
    })
  }, [])

  const ctxValue = useMemo<OverlayContextValue>(
    () => ({ toast, presentActionSheet, confirm }),
    [toast, presentActionSheet, confirm],
  )

  const topToasts = toasts.filter((item) => item.position === 'top')
  const bottomToasts = toasts.filter((item) => item.position === 'bottom')

  return (
    <OverlayContext.Provider value={ctxValue}>
      {children}
      {typeof document !== 'undefined' &&
        topToasts.length > 0 &&
        createPortal(
          <div className="ui-toast-stack ui-toast-top" data-ui-overlay-keep="">
            {topToasts.map((item) => (
              <ToastCard key={item.id} item={item} onDismiss={dismissToast} />
            ))}
          </div>,
          document.body,
        )}
      {typeof document !== 'undefined' &&
        bottomToasts.length > 0 &&
        createPortal(
          <div className="ui-toast-stack ui-toast-bottom" data-ui-overlay-keep="">
            {bottomToasts.map((item) => (
              <ToastCard key={item.id} item={item} onDismiss={dismissToast} />
            ))}
          </div>,
          document.body,
        )}
      {actionSheet && (
        <ActionSheetModal
          opts={actionSheet.opts}
          onFinish={(result) => {
            setActionSheet(null)
            actionSheet.resolve(result)
          }}
        />
      )}
      {confirmReq && (
        <ConfirmModal
          opts={confirmReq.opts}
          onFinish={(ok) => {
            setConfirmReq(null)
            confirmReq.resolve(ok)
          }}
        />
      )}
    </OverlayContext.Provider>
  )
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }): ReactElement {
  return (
    <div className={['ui-toast', item.tone && `ui-toast-${item.tone}`].filter(Boolean).join(' ')}>
      <div role={item.tone === 'danger' ? 'alert' : 'status'}>{item.message}</div>
      {item.action && (
        <button
          type="button"
          className="ui-toast-action"
          onClick={() => {
            item.action?.onClick()
            onDismiss(item.id)
          }}
        >
          {item.action.label}
        </button>
      )}
    </div>
  )
}

function ActionSheetModal({
  opts,
  onFinish,
}: {
  opts: ActionSheetOptions
  onFinish: (result: ActionSheetButton | null) => void
}): ReactElement {
  const id = useId()
  const headerId = opts.header ? `${id}-header` : undefined
  const subHeaderId = opts.subHeader ? `${id}-sub` : undefined
  const mainButtons = opts.buttons.filter((b) => b.role !== 'cancel')
  const cancelButtons = opts.buttons.filter((b) => b.role === 'cancel')

  return (
    <Modal
      role="dialog"
      ariaLabel={headerId ? undefined : '選項'}
      ariaLabelledBy={headerId}
      ariaDescribedBy={subHeaderId}
      onRequestClose={() => onFinish(null)}
      layerClassName="ui-overlay-bottom"
      panelClassName="ui-action-sheet"
    >
      <div className="ui-action-group">
        {(opts.header || opts.subHeader) && (
          <div className="ui-action-head">
            {opts.header && (
              <div id={headerId} className="ui-action-header">
                {opts.header}
              </div>
            )}
            {opts.subHeader && (
              <div id={subHeaderId} className="ui-action-subheader">
                {opts.subHeader}
              </div>
            )}
          </div>
        )}
        {mainButtons.map((btn, idx) => (
          <button
            key={`${btn.text}-${idx}`}
            type="button"
            className={['ui-action', btn.role === 'destructive' && 'ui-action-destructive'].filter(Boolean).join(' ')}
            onClick={() => {
              btn.handler?.()
              onFinish(btn)
            }}
          >
            {btn.text}
          </button>
        ))}
      </div>
      {cancelButtons.length > 0 && (
        <div className="ui-action-group">
          {cancelButtons.map((btn, idx) => (
            <button
              key={`${btn.text}-${idx}`}
              type="button"
              className="ui-action ui-action-cancel"
              onClick={() => {
                btn.handler?.()
                onFinish(btn)
              }}
            >
              {btn.text}
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

function ConfirmModal({
  opts,
  onFinish,
}: {
  opts: ConfirmOptions
  onFinish: (ok: boolean) => void
}): ReactElement {
  const id = useId()
  const titleId = `${id}-title`
  const messageId = opts.message ? `${id}-msg` : undefined

  return (
    <Modal
      role="alertdialog"
      ariaLabelledBy={titleId}
      ariaDescribedBy={messageId}
      onRequestClose={() => onFinish(false)}
      layerClassName="ui-overlay-center"
      panelClassName="ui-confirm"
    >
      <h2 id={titleId} className="ui-confirm-title">
        {opts.title}
      </h2>
      {opts.message && (
        <p id={messageId} className="ui-confirm-message">
          {opts.message}
        </p>
      )}
      <div className="ui-confirm-actions">
        {/* 預設焦點在取消，避免破壞性動作被 Enter 誤觸 */}
        <Button variant="default" data-autofocus="" onClick={() => onFinish(false)}>
          {opts.cancelText ?? '取消'}
        </Button>
        <Button variant={opts.destructive ? 'danger' : 'primary'} onClick={() => onFinish(true)}>
          {opts.confirmText ?? '確定'}
        </Button>
      </div>
    </Modal>
  )
}

export function useToast(): (opts: string | ToastOptions) => void {
  const ctx = useContext(OverlayContext)
  if (!ctx) throw new Error('useToast must be used inside <OverlayProvider>')
  return ctx.toast
}

export function useActionSheet(): (opts: ActionSheetOptions) => Promise<ActionSheetButton | null> {
  const ctx = useContext(OverlayContext)
  if (!ctx) throw new Error('useActionSheet must be used inside <OverlayProvider>')
  return ctx.presentActionSheet
}

export function useConfirm(): (opts: ConfirmOptions) => Promise<boolean> {
  const ctx = useContext(OverlayContext)
  if (!ctx) throw new Error('useConfirm must be used inside <OverlayProvider>')
  return ctx.confirm
}
