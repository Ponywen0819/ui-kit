import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

export interface LongPressOptions {
  /** 觸發長按前的等待毫秒數（預設 500）。 */
  delay?: number
  /** 一般短按；剛觸發過長按時不會呼叫。 */
  onClick?: (e: MouseEvent) => void
  /** 手指移動超過此像素就取消長按，避免捲動或滑動誤觸（預設 10）。 */
  moveTolerance?: number
}

export interface LongPressHandlers {
  onPointerDown: (e: PointerEvent) => void
  onPointerMove: (e: PointerEvent) => void
  onPointerUp: () => void
  onPointerLeave: () => void
  onPointerCancel: () => void
  onClick: (e: MouseEvent) => void
  onContextMenu: (e: MouseEvent) => void
}

/**
 * 以 pointer 事件實作長按；iOS 長按選單／桌面右鍵（contextmenu）也視為長按，確保隨時開得出選單。
 */
export function useLongPress(onLongPress: () => void, options: LongPressOptions = {}): LongPressHandlers {
  const { delay = 500, moveTolerance = 10, onClick } = options
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)
  const cb = useRef(onLongPress)
  const clickCb = useRef(onClick)

  useEffect(() => {
    cb.current = onLongPress
    clickCb.current = onClick
  }, [onLongPress, onClick])

  const clear = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    start.current = null
  }, [])

  useEffect(() => clear, [clear])

  const fire = useCallback(() => {
    fired.current = true
    clear()
    cb.current()
  }, [clear])

  return {
    onPointerDown: (e) => {
      if (e.button !== undefined && e.button > 0) return
      fired.current = false
      clear()
      start.current = { x: e.clientX ?? 0, y: e.clientY ?? 0 }
      timer.current = setTimeout(fire, delay)
    },
    onPointerMove: (e) => {
      if (!start.current) return
      const dx = (e.clientX ?? 0) - start.current.x
      const dy = (e.clientY ?? 0) - start.current.y
      if (Math.hypot(dx, dy) > moveTolerance) clear()
    },
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
    onClick: (e) => {
      if (fired.current) {
        fired.current = false
        e.preventDefault()
        e.stopPropagation()
        return
      }
      clickCb.current?.(e)
    },
    onContextMenu: (e) => {
      e.preventDefault()
      if (fired.current) return
      fire()
    },
  }
}
