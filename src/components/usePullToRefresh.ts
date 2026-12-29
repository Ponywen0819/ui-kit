import { useRef, useState, type TouchEvent } from 'react'

const PULL_THRESHOLD = 80
const MAX_PULL_HEIGHT = 80
const PULL_RESISTANCE = 0.5

interface PullToRefresh {
  pullHeight: number
  refreshing: boolean
  touchHandlers: {
    onTouchStart?: (e: TouchEvent<HTMLElement>) => void
    onTouchMove?: (e: TouchEvent<HTMLElement>) => void
    onTouchEnd?: (e: TouchEvent<HTMLElement>) => void
  }
}

export function usePullToRefresh(onRefresh: (() => Promise<void>) | undefined): PullToRefresh {
  const [pullHeight, setPullHeight] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const pullRef = useRef<{ startY: number; lastY: number } | null>(null)

  if (!onRefresh) return { pullHeight, refreshing, touchHandlers: {} }

  const onTouchStart = (e: TouchEvent<HTMLElement>) => {
    const touch = e.touches[0]
    if (!touch || refreshing || e.currentTarget.scrollTop > 0) return
    pullRef.current = { startY: touch.clientY, lastY: touch.clientY }
  }

  const onTouchMove = (e: TouchEvent<HTMLElement>) => {
    const touch = e.touches[0]
    const pull = pullRef.current
    if (!touch || !pull || refreshing) return
    pull.lastY = touch.clientY
    const distance = Math.max(0, touch.clientY - pull.startY)
    setPullHeight(Math.min(distance * PULL_RESISTANCE, MAX_PULL_HEIGHT))
  }

  const onTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const pull = pullRef.current
    if (!pull) return
    pullRef.current = null
    setPullHeight(0)
    const endY = e.changedTouches[0]?.clientY ?? pull.lastY
    if (refreshing || endY - pull.startY < PULL_THRESHOLD) return
    setRefreshing(true)
    void Promise.resolve(onRefresh()).finally(() => setRefreshing(false))
  }

  return { pullHeight, refreshing, touchHandlers: { onTouchStart, onTouchMove, onTouchEnd } }
}
