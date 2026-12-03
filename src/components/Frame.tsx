import type { ReactElement, ReactNode } from 'react'

export interface TabBarProps {
  /** nav 的 aria-label */
  label: string
  children?: ReactNode
  className?: string
}

/** 底部標籤列，下方自動閃開 safe-bottom。 */
export function TabBar({ label, children, className }: TabBarProps): ReactElement {
  return (
    <nav className={['ui-tabbar', className].filter(Boolean).join(' ')} aria-label={label}>
      {children}
    </nav>
  )
}

export interface AppFrameProps {
  /** true 為寬螢幕側欄版面，false 為窄螢幕底部標籤列版面 */
  wide: boolean
  sideNav?: ReactNode
  tabBar?: ReactNode
  children?: ReactNode
  className?: string
}

/** App 主外框：寬窄切換維持固定插槽，避免 <main> 重新掛載。 */
export function AppFrame({ wide, sideNav, tabBar, children, className }: AppFrameProps): ReactElement {
  return (
    <div className={['ui-frame', wide ? 'ui-frame-wide' : 'ui-frame-tabs', className].filter(Boolean).join(' ')}>
      {wide ? sideNav : null}
      <main className="ui-frame-main">{children}</main>
      {wide ? null : tabBar}
    </div>
  )
}
