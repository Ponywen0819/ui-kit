import type { ReactElement, ReactNode } from 'react'
import { useDocumentTitle } from '../hooks.js'
import { hasContent } from '../internal/markup.js'

export interface NoticeProps {
  title: string
  children?: ReactNode
  /** 同時設成分頁標題，預設 true */
  documentTitle?: boolean
}

/** 只有一個標題與一段話的頁面（找不到、尚未產出、讀取失敗）。 */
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

/** 載入中的提示（role=status，輔助科技會唸）。 */
export function Loading({ children = '載入中…' }: { children?: ReactNode }): ReactElement {
  return (
    <p className="ui-loading" role="status">
      {children}
    </p>
  )
}
