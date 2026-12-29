import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react'
import { Icon, type IconName } from './Icon.js'
import { classNames } from '../internal/markup.js'
import { isPlainLeftClick } from '../internal/pointer.js'

export interface SideNavProps {
  label: string
  header?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

export function SideNav({ label, header, footer, children, className }: SideNavProps): ReactElement {
  return (
    <nav className={classNames('ui-sidenav', className)} aria-label={label}>
      {header != null && <div className="ui-sidenav-header">{header}</div>}
      <ul className="ui-sidenav-links">{children}</ul>
      {footer != null && <div className="ui-sidenav-footer">{footer}</div>}
    </nav>
  )
}

export interface SideNavLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string
  icon?: IconName
  current?: boolean
  shortcut?: string
  onNavigate?: (href: string) => void
  children: ReactNode
}

export function SideNavLink({
  href,
  icon,
  current,
  shortcut,
  onNavigate,
  onClick,
  className,
  children,
  ...rest
}: SideNavLinkProps): ReactElement {
  return (
    <li>
      <a
        href={href}
        aria-current={current ? 'page' : undefined}
        className={classNames('ui-sidenav-link', className)}
        onClick={(e) => {
          onClick?.(e)
          if (!onNavigate || e.defaultPrevented || !isPlainLeftClick(e)) return
          e.preventDefault()
          onNavigate(href)
        }}
        {...rest}
      >
        {icon && <Icon name={icon} size={20} />}
        <span>{children}</span>
        {shortcut && <kbd aria-hidden="true">{shortcut}</kbd>}
      </a>
    </li>
  )
}
