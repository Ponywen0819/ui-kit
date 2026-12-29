import type { ReactElement, ReactNode } from 'react'

export interface PortalLink {
  href: string
  label: string
}

export interface SiteHeaderProps {
  portal?: PortalLink
  brand?: ReactNode
  nav?: ReactNode
  navLabel?: string
  end?: ReactNode
}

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
