import type { ErrorInfo, MouseEvent, ReactElement, ReactNode } from 'react'
import { ContentIdContext, CONTENT_ID, type AppLayout } from './content.js'
import { PageErrorBoundary, type PageErrorLabels } from './PageErrorBoundary.js'
import { ThemeSelect } from './ThemeSelect.js'

export interface AppShellProps {
  /** 站名（導覽列最左邊） */
  brand?: ReactNode
  /** 導覽連結：直接放 router 的 NavLink／Link（aria-current="page" 的那個會變粗） */
  nav?: ReactNode
  /** 導覽列的無障礙名稱 */
  navLabel?: string
  /** 導覽列最右邊；預設是 ThemeSelect，傳 null 就不放 */
  end?: ReactNode
  /** 標頭下方的橫幅（Banner） */
  banners?: ReactNode
  /** single：單欄卡片；reader：兩欄，頁面自己用 ReaderShell。由路由決定，載入中與出錯時外框不變 */
  layout?: AppLayout
  /** 換頁就換的值（例如 pathname）：內容區以它當 key 重掛，出錯的畫面也跟著清掉 */
  pageKey?: string
  /** 主要內容的 id（跳到主要內容的目標） */
  contentId?: string
  skipLinkLabel?: string
  errorLabels?: Partial<PageErrorLabels>
  onError?: (error: unknown, info: ErrorInfo) => void
  /** 加在最外層 .ui-app 上 */
  className?: string
  children: ReactNode
}

/**
 * 整個 App 的外框：跳到主要內容、標頭導覽（≥1024px sticky）、橫幅、置中的內容欄，內容區有錯誤邊界。
 * 手機滿版貼邊；≥768px 置中，各頁同寬（--content-w）。
 */
export function AppShell({
  brand,
  nav,
  navLabel = '主選單',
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
  // 不改網址，只移焦點：鍵盤使用者跳過頁首（兩欄版面還有一長串目錄）直接到內文
  const skip = (e: MouseEvent) => {
    const target = document.getElementById(contentId)
    if (!target) return
    e.preventDefault()
    target.focus()
  }
  return (
    <ContentIdContext.Provider value={contentId}>
      <div className={className ? `ui-app ${className}` : 'ui-app'} data-layout={layout}>
        <a className="ui-skip-link" href={`#${contentId}`} onClick={skip}>
          {skipLinkLabel}
        </a>
        <header className="ui-header">
          <nav className="ui-header-nav" aria-label={navLabel}>
            {brand != null && <span className="ui-brand">{brand}</span>}
            {nav}
            {endNode != null && endNode !== false && <div className="ui-header-end">{endNode}</div>}
          </nav>
        </header>
        {banners}
        <div className="ui-page">
          {/* 兩欄版面的主要內容 id 由 ReaderShell 帶；單欄就是整張卡片 */}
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
