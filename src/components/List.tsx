import { createContext, useContext, type HTMLAttributes, type MouseEventHandler, type ReactElement, type ReactNode } from 'react'
import { Icon } from './Icon.js'
import { classNames } from '../internal/markup.js'

export const InsideSwipeRowContext = createContext(false)

export interface ListItemProps {
  title: ReactNode
  subtitle?: ReactNode
  start?: ReactNode
  end?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
  detail?: boolean
  mainProps?: HTMLAttributes<HTMLElement>
  className?: string
}

export function ListItem({
  title,
  subtitle,
  start,
  end,
  children,
  trailing,
  onClick,
  detail,
  mainProps,
  className,
}: ListItemProps): ReactElement {
  const inSwipe = useContext(InsideSwipeRowContext)
  const { className: mainClass, onClick: mainOnClick, ...restMain } = mainProps ?? {}
  const combinedMainClass = classNames('ui-item-main', mainClass)

  const mainContent = (
    <>
      {start != null && <span className="ui-item-start">{start}</span>}
      <span className="ui-item-text">
        <span className="ui-item-title">{title}</span>
        {subtitle != null && <span className="ui-item-subtitle">{subtitle}</span>}
        {children}
      </span>
      {end != null && <span className="ui-item-end">{end}</span>}
      {detail && <Icon name="chevron-forward" size={18} className="ui-item-detail" />}
    </>
  )

  const mainNode = onClick ? (
    <button
      type="button"
      {...restMain}
      className={combinedMainClass}
      onClick={(e) => {
        mainOnClick?.(e)
        onClick(e)
      }}
    >
      {mainContent}
    </button>
  ) : (
    <div {...restMain} className={combinedMainClass} onClick={mainOnClick}>
      {mainContent}
    </div>
  )

  const Root = inSwipe ? 'div' : 'li'
  return (
    <Root className={classNames('ui-item', className)}>
      {mainNode}
      {trailing != null && <div className="ui-item-trailing">{trailing}</div>}
    </Root>
  )
}

export interface ListHeaderProps {
  children?: ReactNode
  className?: string
}

export function ListHeader({ children, className }: ListHeaderProps): ReactElement {
  return <div className={classNames('ui-list-header', className)}>{children}</div>
}
