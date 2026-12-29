import { useId, type ReactElement, type ReactNode } from 'react'
import { classNames, hasContent } from '../internal/markup.js'

export interface FieldControlProps {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}

export interface FieldProps {
  label: ReactNode
  /** 控制項右側的單位後綴（例如 km、元） */
  suffix?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: (props: FieldControlProps) => ReactNode
  className?: string
}

function controlProps(id: string, descriptionIds: (string | false)[], invalid: boolean): FieldControlProps {
  const describedBy = descriptionIds.filter(Boolean).join(' ')
  return {
    id,
    ...(describedBy && { 'aria-describedby': describedBy }),
    ...(invalid && { 'aria-invalid': true }),
  }
}

/** 表單欄位包裝：自動把 label、suffix、hint、error 用 id／aria-describedby 串到內部的控制項。 */
export function Field({ label, suffix, hint, error, children, className }: FieldProps): ReactElement {
  const id = useId()
  const suffixId = hasContent(suffix) && `${id}-suffix`
  const hintId = hasContent(hint) && `${id}-hint`
  const errorId = hasContent(error) && `${id}-error`
  const control = children(controlProps(id, [suffixId, hintId, errorId], Boolean(errorId)))

  return (
    <div className={classNames('ui-field', errorId && 'ui-field-invalid', className)}>
      <label className="ui-field-label" htmlFor={id}>
        {label}
      </label>
      {suffixId ? (
        <div className="ui-field-control">
          {control}
          <span className="ui-field-suffix" id={suffixId}>
            {suffix}
          </span>
        </div>
      ) : (
        control
      )}
      {hintId && (
        <div className="ui-field-hint" id={hintId}>
          {hint}
        </div>
      )}
      {errorId && (
        <div className="ui-field-error" id={errorId} role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
