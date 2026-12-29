import type { ErrorInfo, MouseEvent, ReactElement, ReactNode } from 'react'
import { ContentIdContext, CONTENT_ID, type AppLayout } from './content.js'
import { PageErrorBoundary, type PageErrorLabels } from './PageErrorBoundary.js'
import { SiteHeader, type PortalLink } from './SiteHeader.js'
import { ThemeSelect } from './ThemeSelect.js'
import { classNames } from '../internal/markup.js'

export interface AppShellProps {
  portal?: PortalLink
  brand?: ReactNode
  nav?: ReactNode
  navLabel?: string
  end?: ReactNode
  banners?: ReactNode
  layout?: AppLayout
  pageKey?: string
  contentId?: string
  skipLinkLabel?: string
  errorLabels?: Partial<PageErrorLabels>
  onError?: (error: unknown, info: ErrorInfo) => void
  className?: string
  children: ReactNode
}

export function AppShell({
  portal,
  brand,
  nav,
  navLabel,
  end,
  banners,
  layout = 'single',
  pageKey,
  contentId = CONTENT_ID,
  skipLinkLabel = '跳到主要內容',
  errorLabels,
  onError,
  className,
  children,
}: AppShellProps): ReactElement {
  const single = layout === 'single'
  const endNode = end === undefined ? <ThemeSelect /> : end
  const focusContent = (e: MouseEvent) => {
    const target = document.getElementById(contentId)
    if (!target) return
    e.preventDefault()
    target.focus()
  }
  return (
    <ContentIdContext.Provider value={contentId}>
      <div className={classNames('ui-app', className)} data-layout={layout}>
        <a className="ui-skip-link" href={`#${contentId}`} onClick={focusContent}>
          {skipLinkLabel}
        </a>
        <SiteHeader portal={portal} brand={brand} nav={nav} navLabel={navLabel} end={endNode} />
        {banners}
        <div className="ui-page">
          <main className="ui-card" id={single ? contentId : undefined} tabIndex={single ? -1 : undefined}>
            <PageErrorBoundary key={pageKey} reader={!single} labels={errorLabels} onError={onError}>
              {children}
            </PageErrorBoundary>
          </main>
        </div>
      </div>
    </ContentIdContext.Provider>
  )
}
