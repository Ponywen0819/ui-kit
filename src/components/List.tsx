import { createContext, useContext, type HTMLAttributes, type MouseEventHandler, type ReactElement, type ReactNode } from 'react'
import { Icon } from './Icon.js'
import { classNames } from '../internal/markup.js'

/** 放在 SwipeRow 裡時由 SwipeRow 自己當 <li>，ListItem 改畫 <div> 避免 <li> 包 <li>。 */
export const InsideSwipeRowContext = createContext(false)

export interface ListItemProps {
  title: ReactNode
  subtitle?: ReactNode
  start?: ReactNode
  end?: ReactNode
  /** 標題下方的額外內容（例如 ProgressBar） */
  children?: ReactNode
  /** 主要區域外面右側的互動元件（例如 Switch、桌面操作按鈕），避免按鈕包按鈕 */
  trailing?: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
  /** 右側顯示向右箭頭 */
  detail?: boolean
  /** 合併到主要區域的屬性（例如 useLongPress 回傳的 handlers），className 會串接 */
  mainProps?: HTMLAttributes<HTMLElement>
  className?: string
}

/** 列表列項目：有 onClick 時主要區域是按鈕，trailing 獨立在按鈕外面。 */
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

/** 列表分組的 sticky 小標。 */
export function ListHeader({ children, className }: ListHeaderProps): ReactElement {
  return <div className={classNames('ui-list-header', className)}>{children}</div>
}
