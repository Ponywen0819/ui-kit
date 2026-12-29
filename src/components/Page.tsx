import {
  forwardRef,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TouchEvent,
} from 'react'
import { Spinner } from './Feedback.js'
import { Icon } from './Icon.js'

export interface PageHeaderProps {
  title: ReactNode
  start?: ReactNode
  end?: ReactNode
  children?: ReactNode
  className?: string
}

export function PageHeader({ title, start, end, children, className }: PageHeaderProps): ReactElement {
  return (
    <header className={['ui-page-header', className].filter(Boolean).join(' ')}>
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
  return <button ref={ref} type={type} className={['ui-header-btn', className].filter(Boolean).join(' ')} {...rest} />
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

const PULL_THRESHOLD = 80

export interface PageProps {
  header?: ReactNode
  children?: ReactNode
  onRefresh?: () => Promise<void>
  className?: string
  hidden?: boolean
  contentRef?: Ref<HTMLDivElement>
}

export function Page({ header, children, onRefresh, className, hidden, contentRef }: PageProps): ReactElement {
  const [pullY, setPullY] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const startYRef = useRef<number | null>(null)
  const lastYRef = useRef(0)

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!onRefresh || refreshing || e.currentTarget.scrollTop > 0) return
    const touch = e.touches[0]
    if (!touch) return
    startYRef.current = touch.clientY
    lastYRef.current = touch.clientY
  }

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null || refreshing) return
    const touch = e.touches[0]
    if (!touch) return
    lastYRef.current = touch.clientY
    const dy = touch.clientY - startYRef.current
    setPullY(dy > 0 ? Math.min(dy * 0.5, 80) : 0)
  }

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return
    const startY = startYRef.current
    startYRef.current = null
    const endY = e.changedTouches[0]?.clientY ?? lastYRef.current
    const dy = endY - startY
    setPullY(0)

    if (onRefresh && !refreshing && dy >= PULL_THRESHOLD) {
      setRefreshing(true)
      void Promise.resolve(onRefresh()).finally(() => {
        setRefreshing(false)
      })
    }
  }

  return (
    <section className={['ui-app-page', className].filter(Boolean).join(' ')} hidden={hidden}>
      {header}
      <div
        ref={contentRef}
        className={['ui-app-content', onRefresh && 'ui-app-content-refresh'].filter(Boolean).join(' ')}
        onTouchStart={onRefresh ? handleTouchStart : undefined}
        onTouchMove={onRefresh ? handleTouchMove : undefined}
        onTouchEnd={onRefresh ? handleTouchEnd : undefined}
      >
        {refreshing && (
          <div className="ui-ptr">
            <Spinner label="更新中" />
          </div>
        )}
        {!refreshing && pullY > 0 && <div className="ui-ptr" aria-hidden="true" style={{ height: pullY }} />}
        {children}
      </div>
    </section>
  )
}
