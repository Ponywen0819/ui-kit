import { useEffect, useRef, useState, type RefObject } from 'react'
import { matchesMedia } from '../../app-hooks/useMediaQuery.js'

const EXIT_FALLBACK_MS = 320

type SheetPhase = 'closed' | 'open' | 'closing'

export function useSheetPhase(
  open: boolean,
  onReopen: () => void,
): { phase: SheetPhase; wrapperRef: RefObject<HTMLDivElement | null> } {
  const [phase, setPhase] = useState<SheetPhase>(open ? 'open' : 'closed')
  const [previousOpen, setPreviousOpen] = useState(open)
  const wrapperRef = useRef<HTMLDivElement>(null)

  if (open !== previousOpen) {
    setPreviousOpen(open)
    if (open) {
      setPhase('open')
      onReopen()
    } else {
      setPhase(matchesMedia('(prefers-reduced-motion: reduce)') ? 'closed' : 'closing')
    }
  }

  useEffect(() => {
    if (phase !== 'closing') return
    const wrapper = wrapperRef.current
    const finish = () => setPhase('closed')
    const onAnimationEnd = (e: Event) => {
      if (e.target === wrapper) finish()
    }
    wrapper?.addEventListener('animationend', onAnimationEnd)
    const timer = setTimeout(finish, EXIT_FALLBACK_MS)
    return () => {
      wrapper?.removeEventListener('animationend', onAnimationEnd)
      clearTimeout(timer)
    }
  }, [phase])

  return { phase, wrapperRef }
}
