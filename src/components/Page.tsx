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
  /** 第二列內容（例如 SegmentedControl） */
  children?: ReactNode
  className?: string
}

/** App 頁頂標題列：標題靠左，有 start（返回、取消）時小一級；上方自動閃開 safe-top。 */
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

/** 頁頂透明按鈕：至少 44px 高。 */
export const HeaderButton = forwardRef<HTMLButtonElement, HeaderButtonProps>(function HeaderButton(
  { className, type = 'button', ...rest },
  ref,
) {
  // oxlint-disable-next-line react/button-has-type -- type 由 props 給，預設 button
  return <button ref={ref} type={type} className={['ui-header-btn', className].filter(Boolean).join(' ')} {...rest} />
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

const PULL_THRESHOLD = 80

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
