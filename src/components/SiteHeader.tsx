import type { ReactElement, ReactNode } from 'react'

/** 子網站回入口網站的連結 */
export interface PortalLink {
  href: string
  /** 入口網站的名稱，顯示在站名前面 */
  label: string
}

export interface SiteHeaderProps {
  /** 入口網站：站名前面多一個「入口 /」連結，讓子網站回得去。入口網站自己不用給 */
  portal?: PortalLink
  /** 站名（最左邊） */
  brand?: ReactNode
  /** 導覽連結：直接放 router 的 NavLink／Link（aria-current="page" 的那個會變粗） */
  nav?: ReactNode
  navLabel?: string
  /** 最右邊 */
  end?: ReactNode
}

/** 頂端導覽列。AppShell 已經內含；AppFrame 的寬螢幕版面用 header 傳入。 */
export function SiteHeader({ portal, brand, nav, navLabel = '主選單', end }: SiteHeaderProps): ReactElement {
  return (
    <header className="ui-header">
      <nav className="ui-header-nav" aria-label={navLabel}>
        {(brand != null || portal) && (
          <span className="ui-brand">
            {portal && (
              <a className="ui-portal" href={portal.href} aria-label={`回到 ${portal.label}`}>
                {portal.label}
              </a>
            )}
            {brand}
          </span>
        )}
        {nav}
        {end != null && end !== false && <div className="ui-header-end">{end}</div>}
      </nav>
    </header>
  )
}
