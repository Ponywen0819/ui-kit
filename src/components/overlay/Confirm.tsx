import { useId, type ReactElement } from 'react'
import { Button } from '../Button.js'
import { Modal } from './Modal.js'

export interface ConfirmOptions {
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  destructive?: boolean
}

interface ConfirmProps {
  options: ConfirmOptions
  onFinish: (confirmed: boolean) => void
}

export function Confirm({ options, onFinish }: ConfirmProps): ReactElement {
  const { title, message, confirmText, cancelText, destructive } = options
  const id = useId()
  const titleId = `${id}-title`
  const messageId = message ? `${id}-msg` : undefined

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
        {title}
      </h2>
      {message && (
        <p id={messageId} className="ui-confirm-message">
          {message}
        </p>
      )}
      <div className="ui-confirm-actions">
        <Button data-autofocus="" onClick={() => onFinish(false)}>
          {cancelText ?? '取消'}
        </Button>
        <Button variant={destructive ? 'danger' : 'primary'} onClick={() => onFinish(true)}>
          {confirmText ?? '確定'}
        </Button>
      </div>
    </Modal>
  )
}
