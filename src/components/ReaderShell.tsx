import { forwardRef, type ReactNode } from 'react'
import { useContentId } from './content.js'

export interface ReaderShellProps {
  side?: ReactNode
  className?: string
  children: ReactNode
}

export const ReaderShell = forwardRef<HTMLDivElement, ReaderShellProps>(function ReaderShell({ side, className, children }, ref) {
  return (
    <div ref={ref} className={className ? `ui-reader ${className}` : 'ui-reader'}>
      <div className="ui-reader-side">{side}</div>
      <div className="ui-reader-body" id={useContentId()} tabIndex={-1}>
        {children}
      </div>
    </div>
  )
})
