import { forwardRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'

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

export interface TabBarActionProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** 按鈕的可及名稱（aria-label） */
  label: string
}

/** 標籤列中間的主要圓形操作按鈕（例如新增紀錄）。 */
export const TabBarAction = forwardRef<HTMLButtonElement, TabBarActionProps>(function TabBarAction(
  { label, className, type = 'button', children, ...rest },
  ref,
) {
  // oxlint-disable-next-line react/button-has-type -- type 由 props 給，預設 button
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={['ui-tab-action', className].filter(Boolean).join(' ')}
      {...rest}
    >
      <span className="ui-tab-action-circle" aria-hidden="true">
        {children}
      </span>
    </button>
  )
})

export interface AppFrameProps {
  /** true 為寬螢幕版面（頂端導覽或側欄），false 為窄螢幕底部標籤列版面 */
  wide: boolean
  /** 寬螢幕的頂端導覽（SiteHeader）；給了就不用 sideNav */
  header?: ReactNode
  sideNav?: ReactNode
  tabBar?: ReactNode
  children?: ReactNode
  className?: string
}

/** App 主外框：寬窄切換維持固定插槽，避免 <main> 重新掛載。 */
export function AppFrame({ wide, header, sideNav, tabBar, children, className }: AppFrameProps): ReactElement {
  const top = wide && header != null
  return (
    <div
      className={['ui-frame', wide ? 'ui-frame-wide' : 'ui-frame-tabs', top && 'ui-frame-top', className]
        .filter(Boolean)
        .join(' ')}
    >
      {wide ? (header ?? sideNav) : null}
      <main className="ui-frame-main">{children}</main>
      {wide ? null : tabBar}
    </div>
  )
}
