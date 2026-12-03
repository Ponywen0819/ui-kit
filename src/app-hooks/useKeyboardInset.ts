import { useEffect, useState } from 'react'

const MIN_INSET = 60

/**
 * 計算螢幕鍵盤佔掉的高度（layout viewport 被 visual viewport 蓋住的部分）。
 * iOS 獨立 PWA 開鍵盤時不會縮短 layout viewport，固定在底部的工具列需要用這個值往上閃開。
 */
export function computeKeyboardInset(
  layoutHeight: number,
  vv: { height: number; offsetTop: number } | null | undefined,
): number {
  if (!vv) return 0
  const inset = Math.round(layoutHeight - vv.height - vv.offsetTop)
  return inset >= MIN_INSET ? inset : 0
}

export function useKeyboardInset(): number {
  const [inset, setInset] = useState(() =>
    typeof window !== 'undefined' ? computeKeyboardInset(window.innerHeight, window.visualViewport) : 0,
  )
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setInset(computeKeyboardInset(window.innerHeight, vv))
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return inset
}
