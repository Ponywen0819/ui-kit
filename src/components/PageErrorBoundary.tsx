import { Component, type ErrorInfo, type ReactElement, type ReactNode } from 'react'
import { Button } from './Button.js'
import { Notice } from './Notice.js'
import { ReaderShell } from './ReaderShell.js'

const CHUNK_FAILED = /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i

export function isChunkError(error: unknown): boolean {
  return error instanceof Error && CHUNK_FAILED.test(error.message)
}

export interface PageErrorLabels {
  staleTitle: string
  staleBody: ReactNode
  errorTitle: string
  errorBody: ReactNode
  reload: string
}

export const PAGE_ERROR_LABELS: PageErrorLabels = {
  staleTitle: '網頁已更新',
  staleBody: '這一頁要用到的程式載不到（網頁剛更新版本，或目前離線）。重新載入就會換成新版。',
  errorTitle: '畫面出錯了',
  errorBody: '這一頁畫到一半出錯了。重新載入再試一次；一直發生的話請回報。',
  reload: '重新載入',
}

export interface PageErrorBoundaryProps {
  children: ReactNode
  reader?: boolean
  labels?: Partial<PageErrorLabels>
  onError?: (error: unknown, info: ErrorInfo) => void
}

function Failed({ error, labels }: { error: unknown; labels: PageErrorLabels }): ReactElement {
  const stale = isChunkError(error)
  return (
    <>
      <Notice title={stale ? labels.staleTitle : labels.errorTitle}>{stale ? labels.staleBody : labels.errorBody}</Notice>
      <p>
        <Button variant="primary" onClick={() => location.reload()}>
          {labels.reload}
        </Button>
      </p>
    </>
  )
}

export class PageErrorBoundary extends Component<PageErrorBoundaryProps, { error: unknown }> {
  state: { error: unknown } = { error: null }

  static getDerivedStateFromError(error: unknown): { error: unknown } {
    return { error }
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    if (this.props.onError) this.props.onError(error, info)
    else console.error(error, info.componentStack)
  }

  render(): ReactNode {
    if (this.state.error == null) return this.props.children
    const failed = <Failed error={this.state.error} labels={{ ...PAGE_ERROR_LABELS, ...this.props.labels }} />
    return this.props.reader ? <ReaderShell>{failed}</ReaderShell> : failed
  }
}
