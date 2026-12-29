import { useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { BREAKPOINTS } from '../breakpoints.js'

export const READER_MIN_WIDTH = BREAKPOINTS.reader

export const isReaderWide = () => window.matchMedia?.(`(min-width: ${READER_MIN_WIDTH}px)`).matches ?? true

const escapeAttr = (v: string) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(v) : v.replace(/["\\]/g, '\\$&'))

export type LinkClickHandler = (id: string) => (e: MouseEvent) => void

export interface SectionNav {
  activeId: string
  goTo: (id: string) => void
  onLinkClick: LinkClickHandler
}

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
  const activeId = ids.includes(chosen) ? chosen : initial()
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
      if (!instant) target.focus?.({ preventScroll: true })
    },
    [rootRef],
  )

  const goTo = useCallback(
    (id: string) => {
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

  useEffect(() => {
    const nav = navRef.current
    const item = nav?.querySelector('[aria-current="true"]')
    if (!activeId || !nav || !item) return
    const box = nav.getBoundingClientRect()
    const rect = item.getBoundingClientRect()
    if (rect.top < box.top) nav.scrollTop -= box.top - rect.top
    else if (rect.bottom > box.bottom) nav.scrollTop += rect.bottom - box.bottom
  }, [activeId, navRef])

  return { activeId, goTo, onLinkClick }
}
