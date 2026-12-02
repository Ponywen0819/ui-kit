import { Children, type ReactElement, type ReactNode } from 'react'

export type BannerTone = 'info' | 'warn' | 'bad'

export interface BannerProps {
  tone?: BannerTone
  /**
   * 常駐的 status 區：永遠畫出 role="status" 的元素，內容從無到有時輔助科技才會唸；沒內容時 CSS 把它藏起來。
   * 不設時沒有內容就什麼都不畫。
   */
  live?: boolean
  className?: string
  children?: ReactNode
}

/** 標頭下方一整條的提示（離線、授權快到期…）。內容跟卡片的內文欄對齊。 */
export function Banner({ tone = 'warn', live = false, className, children }: BannerProps): ReactElement | null {
  // Children.toArray 會丟掉 null／undefined／boolean：`{a && 'A'}{b && 'B'}` 兩個都不成立時也算空的
  const empty = Children.toArray(children).every((c) => c === '')
  if (!live && empty) return null
  const cls = `ui-banner ui-banner-${tone}${className ? ` ${className}` : ''}`
  return live ? (
    <div className={cls} role="status">
      {empty ? null : children}
    </div>
  ) : (
    <div className={cls}>{children}</div>
  )
}
