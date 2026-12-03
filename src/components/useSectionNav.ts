import { useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { BREAKPOINTS } from '../breakpoints.js'

/** 兩欄版面的斷點（styles/reader.css 用同一個值）。 */
export const READER_MIN_WIDTH = BREAKPOINTS.reader

/** 現在是不是兩欄版面。沒有 matchMedia（jsdom）時當作寬螢幕，鍵盤切換才測得到。 */
export const isReaderWide = () => window.matchMedia?.(`(min-width: ${READER_MIN_WIDTH}px)`).matches ?? true

// 舊瀏覽器／測試環境沒有 CSS.escape 時，只跳脫雙引號與反斜線（放在 [data-unit="…"] 裡夠用）
const escapeAttr = (v: string) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(v) : v.replace(/["\\]/g, '\\$&'))

export type LinkClickHandler = (id: string) => (e: MouseEvent) => void

export interface SectionNav {
  /** 目前讀到的那一段 */
  activeId: string
  /** 跳到某一段（改 #hash、捲過去、焦點移過去） */
  goTo: (id: string) => void
  /** 目錄連結的 onClick：帶修飾鍵（新分頁開）時照舊 */
  onLinkClick: LinkClickHandler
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
  const initial = () => {
    const fromHash = window.location.hash.slice(1)
    return ids.includes(fromHash) ? fromHash : (ids[0] ?? '')
  }
  const [chosen, setActiveId] = useState(initial)
  // ids 晚到（資料還在載入時就掛上）或換了一批：選的那項不在裡面就照 hash／第一項算，不必多等一輪 effect
  const activeId = ids.includes(chosen) ? chosen : initial()
  // 點目錄之後的捲動動畫期間，不讓 scroll-spy 把剛選的那一段改掉
  const lockUntil = useRef(0)

  const scrollToUnit = useCallback(
    (id: string, instant = false) => {
      const unit = rootRef.current?.querySelector<HTMLElement>(`[data-unit="${escapeAttr(id)}"]`)
      if (!unit) return
      const prev = unit.previousElementSibling
      const target = (prev?.hasAttribute('data-unit-group') ? prev : unit) as HTMLElement
      setActiveId(id)
      lockUntil.current = Date.now() + 800
      target.scrollIntoView?.({ block: 'start', behavior: instant ? 'instant' : 'auto' })
      // 焦點跟著過去：鍵盤與螢幕閱讀器接著讀的是那一段，而不是停在目錄（手機的目錄還會收起來）
      if (!instant) target.focus?.({ preventScroll: true })
    },
    [rootRef],
  )

  const goTo = useCallback(
    (id: string) => {
      // 沿用 history.state：router 把自己的 key／idx 存在裡面，換成 null 會弄壞上一頁
      window.history.replaceState(window.history.state, '', `#${id}`)
      scrollToUnit(id)
    },
    [scrollToUnit],
  )

  const onLinkClick: LinkClickHandler = useCallback(
    (id: string) => (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      goTo(id)
    },
    [goTo],
  )

  // 開頁時的 #hash 只捲一次：重抓資料（ids 換成新的陣列）時不要把讀者拉回去
  const openedAt = useRef(false)
  useEffect(() => {
    if (openedAt.current || !ids.length) return
    openedAt.current = true
    const id = window.location.hash.slice(1)
    if (ids.includes(id)) scrollToUnit(id, true)
  }, [ids, scrollToUnit])

  useEffect(() => {
    const onHashChange = () => {
      const id = window.location.hash.slice(1)
      if (ids.includes(id)) scrollToUnit(id)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [ids, scrollToUnit])

  // 開頭已越過視窗上方 30% 的最後一段是目前項；捲到底時是最後一段。一個畫格最多算一次
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      if (Date.now() < lockUntil.current || !isReaderWide()) return
      const units = [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-unit]') ?? [])]
      let id = units[0]?.dataset.unit
      for (const unit of units) {
        if (unit.getBoundingClientRect().top > window.innerHeight * 0.3) break
        id = unit.dataset.unit
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) id = units.at(-1)?.dataset.unit
      if (id) setActiveId(id)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [rootRef])

  // 只捲目錄自己：scrollIntoView 會干擾頁面正在進行的捲動
  useEffect(() => {
    const nav = navRef.current
    const item = nav?.querySelector('[aria-current="true"]')
    if (!nav || !item) return
    const box = nav.getBoundingClientRect()
    const rect = item.getBoundingClientRect()
    if (rect.top < box.top) nav.scrollTop -= box.top - rect.top
    else if (rect.bottom > box.bottom) nav.scrollTop += rect.bottom - box.bottom
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- activeId 變了要重新對齊
  }, [activeId, navRef])

  return { activeId, goTo, onLinkClick }
}
