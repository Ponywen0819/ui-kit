import { useId, type ReactElement, type ReactNode } from 'react'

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

/** 表單欄位包裝：自動把 label、suffix、hint、error 用 id／aria-describedby 串到內部的控制項。 */
export function Field({ label, suffix, hint, error, children, className }: FieldProps): ReactElement {
  const id = useId()
  const hasSuffix = suffix != null && suffix !== '' && typeof suffix !== 'boolean'
  const hasHint = hint != null && hint !== '' && typeof hint !== 'boolean'
  const hasError = error != null && error !== '' && typeof error !== 'boolean'
  const suffixId = `${id}-suffix`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hasSuffix && suffixId, hasHint && hintId, hasError && errorId].filter(Boolean).join(' ') || undefined

  const controlProps: FieldControlProps = {
    id,
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(hasError ? { 'aria-invalid': true } : {}),
  }

  return (
    <div className={['ui-field', hasError && 'ui-field-invalid', className].filter(Boolean).join(' ')}>
      <label className="ui-field-label" htmlFor={id}>
        {label}
      </label>
      {hasSuffix ? (
        <div className="ui-field-control">
          {children(controlProps)}
          <span className="ui-field-suffix" id={suffixId}>
            {suffix}
          </span>
        </div>
      ) : (
        children(controlProps)
      )}
      {hasHint && (
        <div className="ui-field-hint" id={hintId}>
          {hint}
        </div>
      )}
      {hasError && (
        <div className="ui-field-error" id={errorId} role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
