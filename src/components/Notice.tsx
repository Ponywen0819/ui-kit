import type { ReactElement, ReactNode } from 'react'
import { useDocumentTitle } from '../hooks.js'
import { hasContent } from '../internal/markup.js'

export interface NoticeProps {
  title: string
  children?: ReactNode
  documentTitle?: boolean
}

export function Notice({ title, children, documentTitle = true }: NoticeProps): ReactElement {
  return (
    <>
      {documentTitle && <DocumentTitle title={title} />}
      <h1>{title}</h1>
      {hasContent(children) && <p>{children}</p>}
    </>
  )
}

function DocumentTitle({ title }: { title: string }): null {
  useDocumentTitle(title)
  return null
}

export function Loading({ children = '載入中…' }: { children?: ReactNode }): ReactElement {
  return (
    <p className="ui-loading" role="status">
      {children}
    </p>
  )
}
