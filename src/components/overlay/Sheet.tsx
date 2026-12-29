import { useRef, type ReactElement, type ReactNode } from 'react'
import { classNames } from '../../internal/markup.js'
import { Modal } from './Modal.js'
import { useSheetDrag } from './useSheetDrag.js'
import { useSheetPhase } from './useSheetPhase.js'

export type SheetDetent = 'large' | 'full'

export interface SheetProps {
  open: boolean
  /** 使用者要求關閉且 canClose 通過後呼叫；由父層把 open 改為 false */
  onClose: () => void
  /** 關閉前詢問（Esc、點背景、往下拖關閉）；回傳 false 就不關 */
  canClose?: () => boolean | Promise<boolean>
  label?: string
  labelledBy?: string
  presentation?: 'sheet' | 'dialog'
  detent?: SheetDetent
  onDetentChange?: (detent: SheetDetent) => void
  className?: string
  children?: ReactNode
}

function useGuardedClose({ canClose, onClose }: Pick<SheetProps, 'canClose' | 'onClose'>): () => Promise<boolean> {
  const askingRef = useRef(false)
  return async () => {
    if (askingRef.current) return false
    askingRef.current = true
    try {
      const allowed = canClose ? await canClose() : true
      if (allowed) onClose()
      return allowed
    } finally {
      askingRef.current = false
    }
  }
}

/** 手機 bottom sheet／桌面置中對話框；sheet 模式支援把手點擊與拖曳切換高度或關閉。 */
export function Sheet({
  open,
  onClose,
  canClose,
  label,
  labelledBy,
  presentation = 'sheet',
  detent = 'large',
  onDetentChange,
  className,
  children,
}: SheetProps): ReactElement | null {
  const isSheet = presentation === 'sheet'
  const requestClose = useGuardedClose({ canClose, onClose })
  const drag = useSheetDrag({ enabled: isSheet, detent, onDetentChange, requestClose })
  const { phase, wrapperRef } = useSheetPhase(open, drag.resetDrag)

  if (phase === 'closed') return null

  return (
    <Modal
      closing={phase === 'closing'}
      ariaLabel={label}
      ariaLabelledBy={labelledBy}
      onRequestClose={() => void requestClose()}
      layerClassName={isSheet ? 'ui-overlay-bottom' : 'ui-overlay-center'}
      panelClassName="ui-sheet-dialog"
      renderWrapper={(dialogNode) => (
        <div
          ref={wrapperRef}
          className={classNames(isSheet ? `ui-sheet ui-sheet-${detent}` : 'ui-dialog', className)}
          data-state={phase}
          style={drag.dragY !== 0 ? { transform: `translateY(${drag.dragY}px)`, transition: 'none' } : undefined}
          {...drag.dragHandlers}
        >
          {dialogNode}
        </div>
      )}
    >
      {isSheet && <SheetHandle detent={detent} onClick={drag.onHandleClick} />}
      <div className="ui-sheet-body">{children}</div>
    </Modal>
  )
}

function SheetHandle({ detent, onClick }: { detent: SheetDetent; onClick: () => void }): ReactElement {
  return (
    <button
      type="button"
      className="ui-sheet-handle"
      aria-label={detent === 'large' ? '展開' : '收合'}
      onClick={onClick}
    >
      <span className="ui-sheet-handle-bar" aria-hidden="true" />
    </button>
  )
}
