import { useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { BREAKPOINTS, mediaUp } from '../breakpoints.js'
import { isPlainLeftClick } from '../internal/pointer.js'

/** 兩欄版面的斷點（styles/reader.css 用同一個值）。 */
export const READER_MIN_WIDTH = BREAKPOINTS.reader

/** 現在是不是兩欄版面。沒有 matchMedia（jsdom）時當作寬螢幕，鍵盤切換才測得到。 */
export const isReaderWide = () => window.matchMedia?.(mediaUp('reader')).matches ?? true

export type LinkClickHandler = (id: string) => (e: MouseEvent) => void

export interface SectionNav {
  /** 目前讀到的那一段 */
  activeId: string
  /** 跳到某一段（改 #hash、捲過去、焦點移過去） */
  goTo: (id: string) => void
  /** 目錄連結的 onClick：帶修飾鍵（新分頁開）時照舊 */
  onLinkClick: LinkClickHandler
}

const SPY_PAUSE_AFTER_JUMP_MS = 800
const READING_LINE_RATIO = 0.3
const PAGE_END_TOLERANCE_PX = 2

const escapeAttribute = (value: string) =>
  typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/["\\]/g, '\\$&')

const idFromHash = () => window.location.hash.slice(1)

function findScrollTarget(root: HTMLElement | null, id: string): HTMLElement | null {
  const unit = root?.querySelector<HTMLElement>(`[data-unit="${escapeAttribute(id)}"]`) ?? null
  const groupTitle = unit?.previousElementSibling
  return groupTitle?.hasAttribute('data-unit-group') ? (groupTitle as HTMLElement) : unit
}

function findUnitBeingRead(units: HTMLElement[]): HTMLElement | undefined {
  const pageEnd = document.documentElement.scrollHeight - PAGE_END_TOLERANCE_PX
  if (window.scrollY + window.innerHeight >= pageEnd) return units.at(-1)
  const readingLine = window.innerHeight * READING_LINE_RATIO
  const nextIndex = units.findIndex((unit) => unit.getBoundingClientRect().top > readingLine)
  return nextIndex === -1 ? units.at(-1) : units[Math.max(0, nextIndex - 1)]
}

function useScrollSpy(
  rootRef: RefObject<HTMLElement | null>,
  pausedUntilRef: { readonly current: number },
  onRead: (id: string) => void,
): void {
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      if (Date.now() < pausedUntilRef.current || !isReaderWide()) return
      const units = [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-unit]') ?? [])]
      const id = findUnitBeingRead(units)?.dataset.unit
      if (id) onRead(id)
    }
    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [rootRef, pausedUntilRef, onRead])
}

function useKeepActiveLinkVisible(navRef: RefObject<HTMLElement | null>, activeId: string): void {
  useEffect(() => {
    const nav = navRef.current
    const link = nav?.querySelector('[aria-current="true"]')
    if (!activeId || !nav || !link) return
    const navBox = nav.getBoundingClientRect()
    const linkBox = link.getBoundingClientRect()
    if (linkBox.top < navBox.top) nav.scrollTop -= navBox.top - linkBox.top
    else if (linkBox.bottom > navBox.bottom) nav.scrollTop += linkBox.bottom - navBox.bottom
  }, [activeId, navRef])
}

function useHashNavigation(ids: string[], jumpTo: (id: string) => void, scrollTo: (id: string) => void): void {
  const handledInitialHash = useRef(false)
  useEffect(() => {
    if (handledInitialHash.current || !ids.length) return
    handledInitialHash.current = true
    if (ids.includes(idFromHash())) jumpTo(idFromHash())
  }, [ids, jumpTo])

  useEffect(() => {
    const onHashChange = () => {
      if (ids.includes(idFromHash())) scrollTo(idFromHash())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [ids, scrollTo])
}

/**
 * 目錄與內文的連動：目前項、點擊捲動、#hash、scroll-spy（只在兩欄版面）。
 *
 * - 內文每一段要帶 `data-unit="<id>"`（不用 id：自己捲動才能避開 sticky 標頭），建議再加 tabIndex={-1} 讓焦點移得過去。
 * - 一組的小標題帶 `data-unit-group`：跳到該組第一段時會捲到小標題，才看得出它屬於哪一組。
 * - navRef 是目錄的捲動容器：目前項跑出去時只捲目錄自己。
 * - 頁面本身（window）要是捲動的那一層：scroll-spy 聽的是 window 的捲動，內文放在自己會捲的容器裡（例如 Ionic 的 IonContent）時目前項不會跟著變，點擊跳轉仍然可用。
 * - 用的是 #hash：HashRouter（網址本身就在 # 後面）不適用。
 */
export function useSectionNav(
  ids: string[],
  rootRef: RefObject<HTMLElement | null>,
  navRef: RefObject<HTMLElement | null>,
): SectionNav {
  const defaultId = () => (ids.includes(idFromHash()) ? idFromHash() : (ids[0] ?? ''))
  const [chosenId, setChosenId] = useState(defaultId)
  const activeId = ids.includes(chosenId) ? chosenId : defaultId()
  const spyPausedUntil = useRef(0)

  const reveal = useCallback(
    (id: string, behavior: ScrollBehavior) => {
      const target = findScrollTarget(rootRef.current, id)
      if (!target) return null
      setChosenId(id)
      spyPausedUntil.current = Date.now() + SPY_PAUSE_AFTER_JUMP_MS
      target.scrollIntoView?.({ block: 'start', behavior })
      return target
    },
    [rootRef],
  )

  const jumpTo = useCallback((id: string) => void reveal(id, 'instant'), [reveal])
  const scrollTo = useCallback((id: string) => reveal(id, 'auto')?.focus({ preventScroll: true }), [reveal])

  const goTo = useCallback(
    (id: string) => {
      window.history.replaceState(window.history.state, '', `#${id}`)
      scrollTo(id)
    },
    [scrollTo],
  )

  const onLinkClick: LinkClickHandler = useCallback(
    (id) => (e) => {
      if (!isPlainLeftClick(e)) return
      e.preventDefault()
      goTo(id)
    },
    [goTo],
  )

  useHashNavigation(ids, jumpTo, scrollTo)
  useScrollSpy(rootRef, spyPausedUntil, setChosenId)
  useKeepActiveLinkVisible(navRef, activeId)

  return { activeId, goTo, onLinkClick }
}
