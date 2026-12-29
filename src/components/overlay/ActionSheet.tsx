import { useId, type ReactElement } from 'react'
import { classNames } from '../../internal/markup.js'
import { Modal } from './Modal.js'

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

interface ActionSheetProps {
  options: ActionSheetOptions
  onFinish: (result: ActionSheetButton | null) => void
}

export function ActionSheet({ options, onFinish }: ActionSheetProps): ReactElement {
  const { header, subHeader, buttons } = options
  const id = useId()
  const headerId = header ? `${id}-header` : undefined
  const subHeaderId = subHeader ? `${id}-sub` : undefined
  const cancelButtons = buttons.filter((button) => button.role === 'cancel')

  const renderButton = (button: ActionSheetButton, idx: number) => (
    <button
      key={`${button.text}-${idx}`}
      type="button"
      className={classNames('ui-action', button.role && `ui-action-${button.role}`)}
      onClick={() => {
        button.handler?.()
        onFinish(button)
      }}
    >
      {button.text}
    </button>
  )

  return (
    <Modal
      ariaLabel={headerId ? undefined : '選項'}
      ariaLabelledBy={headerId}
      ariaDescribedBy={subHeaderId}
      onRequestClose={() => onFinish(null)}
      layerClassName="ui-overlay-bottom"
      panelClassName="ui-action-sheet"
    >
      <div className="ui-action-group">
        {(header || subHeader) && (
          <div className="ui-action-head">
            {header && (
              <div id={headerId} className="ui-action-header">
                {header}
              </div>
            )}
            {subHeader && (
              <div id={subHeaderId} className="ui-action-subheader">
                {subHeader}
              </div>
            )}
          </div>
        )}
        {buttons.filter((button) => button.role !== 'cancel').map(renderButton)}
      </div>
      {cancelButtons.length > 0 && <div className="ui-action-group">{cancelButtons.map(renderButton)}</div>}
    </Modal>
  )
}
