import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react'
import { Icon, type IconName } from './Icon.js'

export interface SideNavProps {
  /** nav 的 aria-label */
  label: string
  header?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

/** 桌面側欄導覽容器，搭配 SideNavLink 使用。 */
export function SideNav({ label, header, footer, children, className }: SideNavProps): ReactElement {
  return (
    <nav className={['ui-sidenav', className].filter(Boolean).join(' ')} aria-label={label}>
      {header != null && <div className="ui-sidenav-header">{header}</div>}
      <ul className="ui-sidenav-links">{children}</ul>
      {footer != null && <div className="ui-sidenav-footer">{footer}</div>}
    </nav>
  )
}

export interface SideNavLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string
  icon?: IconName
  /** 目前頁面時標記 aria-current="page" */
  current?: boolean
  /** 給眼睛看的快捷鍵提示（aria-hidden） */
  shortcut?: string
  /** 一般左鍵點擊時攔截並呼叫（帶修飾鍵或中鍵則交給瀏覽器開新分頁） */
  onNavigate?: (href: string) => void
  children: ReactNode
}

/** 側欄導覽項目（<li><a>）。 */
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
        className={['ui-sidenav-link', className].filter(Boolean).join(' ')}
        onClick={(e) => {
          onClick?.(e)
          if (
            onNavigate &&
            !e.defaultPrevented &&
            e.button === 0 &&
            !e.ctrlKey &&
            !e.metaKey &&
            !e.shiftKey &&
            !e.altKey
          ) {
            e.preventDefault()
            onNavigate(href)
          }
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
