import { forwardRef, type ReactNode } from 'react'
import { useContentId } from './content.js'
import { classNames } from '../internal/markup.js'

export interface ReaderShellProps {
  side?: ReactNode
  className?: string
  children: ReactNode
}

export const ReaderShell = forwardRef<HTMLDivElement, ReaderShellProps>(function ReaderShell({ side, className, children }, ref) {
  return (
    <div ref={ref} className={classNames('ui-reader', className)}>
      <div className="ui-reader-side">{side}</div>
      <div className="ui-reader-body" id={useContentId()} tabIndex={-1}>
        {children}
      </div>
    </div>
  )
})
