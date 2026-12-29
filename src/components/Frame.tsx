import { forwardRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'

export interface TabBarProps {
  label: string
  children?: ReactNode
  className?: string
}

export function TabBar({ label, children, className }: TabBarProps): ReactElement {
  return (
    <nav className={['ui-tabbar', className].filter(Boolean).join(' ')} aria-label={label}>
      {children}
    </nav>
  )
}

export interface TabBarActionProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  label: string
}

export const TabBarAction = forwardRef<HTMLButtonElement, TabBarActionProps>(function TabBarAction(
  { label, className, type = 'button', children, ...rest },
  ref,
) {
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
  wide: boolean
  header?: ReactNode
  sideNav?: ReactNode
  tabBar?: ReactNode
  children?: ReactNode
  className?: string
}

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
