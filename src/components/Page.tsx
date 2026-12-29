import { forwardRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode, type Ref } from 'react'
import { Spinner } from './Feedback.js'
import { Icon } from './Icon.js'
import { usePullToRefresh } from './usePullToRefresh.js'
import { classNames } from '../internal/markup.js'

export interface PageHeaderProps {
  title: ReactNode
  start?: ReactNode
  end?: ReactNode
  children?: ReactNode
  className?: string
}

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

export const HeaderButton = forwardRef<HTMLButtonElement, HeaderButtonProps>(function HeaderButton(
  { className, type = 'button', ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={classNames('ui-header-btn', className)} {...rest} />
})

export interface BackButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label?: string
}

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
  onRefresh?: () => Promise<void>
  className?: string
  hidden?: boolean
  contentRef?: Ref<HTMLDivElement>
}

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
