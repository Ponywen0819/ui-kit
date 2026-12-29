import { forwardRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { classNames } from '../internal/markup.js'

export interface TabBarProps {
  label: string
  children?: ReactNode
  className?: string
}

export function TabBar({ label, children, className }: TabBarProps): ReactElement {
  return (
    <nav className={classNames('ui-tabbar', className)} aria-label={label}>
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
      className={classNames('ui-tab-action', className)}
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
      className={classNames('ui-frame', wide ? 'ui-frame-wide' : 'ui-frame-tabs', top && 'ui-frame-top', className)}
    >
      {wide ? (header ?? sideNav) : null}
      <main className="ui-frame-main">{children}</main>
      {wide ? null : tabBar}
    </div>
  )
}
