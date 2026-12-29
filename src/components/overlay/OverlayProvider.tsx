import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from 'react'
import { ActionSheet, type ActionSheetButton, type ActionSheetOptions } from './ActionSheet.js'
import { Confirm, type ConfirmOptions } from './Confirm.js'
import { ToastStack, useToastQueue, type ToastOptions } from './Toast.js'
import { useModalRequest } from './useModalRequest.js'

interface OverlayContextValue {
  toast: (opts: string | ToastOptions) => void
  presentActionSheet: (opts: ActionSheetOptions) => Promise<ActionSheetButton | null>
  confirm: (opts: ConfirmOptions) => Promise<boolean>
}

const OverlayContext = createContext<OverlayContextValue | null>(null)

/** 掛在 App 最外層，提供 toast、action sheet、confirm 的容器與 hook。 */
export function OverlayProvider({ children }: { children: ReactNode }): ReactElement {
  const { toasts, toast, dismissToast } = useToastQueue()
  const actionSheet = useModalRequest<ActionSheetOptions, ActionSheetButton | null>(null)
  const confirmation = useModalRequest<ConfirmOptions, boolean>(false)

  const presentActionSheet = actionSheet.present
  const confirm = confirmation.present
  const context = useMemo(() => ({ toast, presentActionSheet, confirm }), [toast, presentActionSheet, confirm])

  return (
    <OverlayContext.Provider value={context}>
      {children}
      <ToastStack position="top" toasts={toasts} onDismiss={dismissToast} />
      <ToastStack position="bottom" toasts={toasts} onDismiss={dismissToast} />
      {actionSheet.options && <ActionSheet options={actionSheet.options} onFinish={actionSheet.finish} />}
      {confirmation.options && <Confirm options={confirmation.options} onFinish={confirmation.finish} />}
    </OverlayContext.Provider>
  )
}

function useOverlay(hookName: string): OverlayContextValue {
  const context = useContext(OverlayContext)
  if (!context) throw new Error(`${hookName} must be used inside <OverlayProvider>`)
  return context
}

export function useToast(): OverlayContextValue['toast'] {
  return useOverlay('useToast').toast
}

export function useActionSheet(): OverlayContextValue['presentActionSheet'] {
  return useOverlay('useActionSheet').presentActionSheet
}

export function useConfirm(): OverlayContextValue['confirm'] {
  return useOverlay('useConfirm').confirm
}
