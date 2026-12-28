import type { ReactElement, ReactNode } from 'react'

export interface SiteHeaderProps {
  /** 站名（最左邊） */
  brand?: ReactNode
  /** 導覽連結：直接放 router 的 NavLink／Link（aria-current="page" 的那個會變粗） */
  nav?: ReactNode
  navLabel?: string
  /** 最右邊 */
  end?: ReactNode
}

/** 頂端導覽列。AppShell 已經內含；AppFrame 的寬螢幕版面用 header 傳入。 */
export function SiteHeader({ brand, nav, navLabel = '主選單', end }: SiteHeaderProps): ReactElement {
  return (
    <header className="ui-header">
      <nav className="ui-header-nav" aria-label={navLabel}>
        {brand != null && <span className="ui-brand">{brand}</span>}
        {nav}
        {end != null && end !== false && <div className="ui-header-end">{end}</div>}
      </nav>
    </header>
  )
}
