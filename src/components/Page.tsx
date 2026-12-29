import { forwardRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode, type Ref } from 'react'
import { Spinner } from './Feedback.js'
import { Icon } from './Icon.js'
import { usePullToRefresh } from './usePullToRefresh.js'
import { classNames } from '../internal/markup.js'

export interface PageHeaderProps {
  title: ReactNode
  start?: ReactNode
  end?: ReactNode
  /** 第二列內容（例如 SegmentedControl） */
  children?: ReactNode
  className?: string
}

/** App 頁頂標題列：標題靠左，有 start（返回、取消）時小一級；上方自動閃開 safe-top。 */
export function PageHeader({ title, start, end, children, className }: PageHeaderProps): ReactElement {
  return (
    <header className={classNames('ui-page-header', className)}>
      <div className="ui-page-header-row">
        <div className="ui-page-header-start">{start}</div>
        <h1 className="ui-page-title">{title}</h1>
        <div className="ui-page-header-end">{end}</div>
      </div>
      {children != null && <div className="ui-page-header-row2">{children}</div>}
    </header>
  )
}

export type HeaderButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

/** 頁頂透明按鈕：至少 44px 高。 */
export const HeaderButton = forwardRef<HTMLButtonElement, HeaderButtonProps>(function HeaderButton(
  { className, type = 'button', ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={classNames('ui-header-btn', className)} {...rest} />
})

export interface BackButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label?: string
}

/** 頁頂返回按鈕（左箭頭加文字）。 */
export const BackButton = forwardRef<HTMLButtonElement, BackButtonProps>(function BackButton(
  { label = '返回', ...rest },
  ref,
) {
  return (
    <HeaderButton ref={ref} {...rest}>
      <Icon name="chevron-back" size={20} />
      <span>{label}</span>
    </HeaderButton>
  )
})

export interface PageProps {
  header?: ReactNode
  children?: ReactNode
  /** 下拉更新回呼；觸發期間頂端顯示 Spinner，Promise 結束後自動收合 */
  onRefresh?: () => Promise<void>
  className?: string
  hidden?: boolean
  contentRef?: Ref<HTMLDivElement>
}

/** 獨立捲動的 App 頁面容器，支援下拉更新。 */
export function Page({ header, children, onRefresh, className, hidden, contentRef }: PageProps): ReactElement {
  const { pullHeight, refreshing, touchHandlers } = usePullToRefresh(onRefresh)

  return (
    <section className={classNames('ui-app-page', className)} hidden={hidden}>
      {header}
      <div
        ref={contentRef}
        className={classNames('ui-app-content', onRefresh && 'ui-app-content-refresh')}
        {...touchHandlers}
      >
        {refreshing && (
          <div className="ui-ptr">
            <Spinner label="更新中" />
          </div>
        )}
        {!refreshing && pullHeight > 0 && <div className="ui-ptr" aria-hidden="true" style={{ height: pullHeight }} />}
        {children}
      </div>
    </section>
  )
}
