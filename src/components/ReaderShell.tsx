import { forwardRef, type ReactNode } from 'react'
import { useContentId } from './content.js'
import { classNames } from '../internal/markup.js'

export interface ReaderShellProps {
  /** 左欄（≥1100px 才是左欄；窄螢幕排在內文上面）：標題、目錄、搜尋框… */
  side?: ReactNode
  /** 加在 .ui-reader 上 */
  className?: string
  children: ReactNode
}

/**
 * ≥1100px 的兩欄版面：左欄 sticky、右欄是白卡一路往下捲。放在 AppShell layout="reader" 裡。
 * 同一路由的每個狀態（載入中、出錯、有資料）都包在裡面，外框才不會跳動。右欄帶主要內容 id（跳到主要內容的目標）。
 */
export const ReaderShell = forwardRef<HTMLDivElement, ReaderShellProps>(function ReaderShell({ side, className, children }, ref) {
  return (
    <div ref={ref} className={classNames('ui-reader', className)}>
      <div className="ui-reader-side">{side}</div>
      <div className="ui-reader-body" id={useContentId()} tabIndex={-1}>
        {children}
      </div>
    </div>
  )
})
