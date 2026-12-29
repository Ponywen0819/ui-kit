import { forwardRef, useRef, type MouseEvent, type ReactElement, type ReactNode } from 'react'
import type { LinkClickHandler } from './useSectionNav.js'

export interface TocItem {
  id: string
  label: ReactNode
  title?: string
  meta?: ReactNode
}

export interface TocGroup {
  label?: ReactNode
  items: TocItem[]
}

export interface TocListProps {
  groups: TocGroup[]
  activeId?: string
  onLinkClick: LinkClickHandler
}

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
  label: string
}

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
  summary?: ReactNode
  label: string
}

export function MobileToc({ groups, onLinkClick, summary = '目錄', label }: MobileTocProps): ReactElement {
  const ref = useRef<HTMLDetailsElement>(null)
  const jump: LinkClickHandler = (id) => {
    const go = onLinkClick(id)
    return (e: MouseEvent) => {
      go(e)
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
