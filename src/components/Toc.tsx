import { forwardRef, useRef, type MouseEvent, type ReactElement, type ReactNode } from 'react'
import type { LinkClickHandler } from './useSectionNav.js'

export interface TocItem {
  id: string
  label: ReactNode
  /** 滑鼠停留時的全文（label 是字串時預設就是它；桌機目錄最多顯示兩行） */
  title?: string
  /** 靠右的次要資訊（例如份數） */
  meta?: ReactNode
}

export interface TocGroup {
  /** 分組小標；沒有就不顯示 */
  label?: ReactNode
  items: TocItem[]
}

export interface TocListProps {
  groups: TocGroup[]
  activeId?: string
  onLinkClick: LinkClickHandler
}

/** 目錄的各組（小標＋每項）。桌機的 Toc 與手機的 MobileToc 共用。 */
export function TocList({ groups, activeId, onLinkClick }: TocListProps): ReactElement {
  return <>{groups.map((group, gi) => (
    <div key={gi}>
      {group.label != null && group.label !== '' && <p className="ui-toc-title">{group.label}</p>}
      <ul className="ui-toc-list">
        {group.items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              title={item.title ?? (typeof item.label === 'string' ? item.label : undefined)}
              aria-current={activeId !== undefined && item.id === activeId ? 'true' : undefined}
              onClick={onLinkClick(item.id)}
            >
              <span className="ui-toc-label">{item.label}</span>
              {item.meta != null && (
                <>
                  {' '}
                  <small className="ui-toc-meta">{item.meta}</small>
                </>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ))}</>
}

export interface TocProps extends TocListProps {
  /** nav 的無障礙名稱 */
  label: string
}

/** 兩欄版面左欄的目錄（≥1100px 才顯示）。ref 給 useSectionNav 的 navRef。 */
export const Toc = forwardRef<HTMLElement, TocProps>(function Toc({ label, ...list }, ref) {
  return (
    <nav ref={ref} className="ui-toc" aria-label={label}>
      <TocList {...list} />
    </nav>
  )
})

export interface MobileTocProps {
  groups: TocGroup[]
  onLinkClick: LinkClickHandler
  /** 收合列的文字 */
  summary?: ReactNode
  /** nav 的無障礙名稱 */
  label: string
}

/**
 * 窄螢幕（<1100px，沒有左欄）的目錄：內文上面一個收合的區塊，點了就跳過去並收起來，捲回來時不會擋住內文。
 * 手指點得到：收合列與每一項都超過 40px 高。
 */
export function MobileToc({ groups, onLinkClick, summary = '目錄', label }: MobileTocProps): ReactElement {
  const ref = useRef<HTMLDetailsElement>(null)
  const jump: LinkClickHandler = (id) => {
    const go = onLinkClick(id)
    return (e: MouseEvent) => {
      go(e)
      // 帶修飾鍵（新分頁開）時照舊、目錄不收；真的跳過去了才收起來（焦點已移到那一段）
      if (e.defaultPrevented && ref.current) ref.current.open = false
    }
  }
  return (
    <details ref={ref} className="ui-mobile-toc">
      <summary>{summary}</summary>
      <nav aria-label={label}>
        <TocList groups={groups} onLinkClick={jump} />
      </nav>
    </details>
  )
}
