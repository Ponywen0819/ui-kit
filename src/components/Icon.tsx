import type { ReactElement } from 'react'
import { classNames } from '../internal/markup.js'

export const ICON_NAMES = [
  'home',
  'list',
  'stats',
  'bell',
  'settings',
  'check-circle',
  'circle',
  'chevron-back',
  'chevron-forward',
  'plus',
  'close',
] as const

export type IconName = (typeof ICON_NAMES)[number]

export interface IconProps {
  name: IconName
  size?: number
  /** 有給時當作有意義的圖片（role="img"）；沒給時視為裝飾（aria-hidden） */
  label?: string
  className?: string
}

const GLYPHS: Record<IconName, ReactElement> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
    </>
  ),
  list: <path d="M4 6h.01M4 12h.01M4 18h.01M8.5 6H20M8.5 12H20M8.5 18H20" />,
  stats: <path d="M4 20h16M7 20v-6M12 20V8M17 20v-9" />,
  bell: (
    <>
      <path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
    </>
  ),
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.5 11 15l4.5-5.5" />
    </>
  ),
  circle: <circle cx="12" cy="12" r="9" />,
  'chevron-back': <path d="m15 6-6 6 6 6" />,
  'chevron-forward': <path d="m9 6 6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
}

/** 簡單線條圖示：內嵌 SVG，顏色跟著 currentColor 走。 */
export function Icon({ name, size = 24, label, className }: IconProps): ReactElement {
  const a11y = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true, focusable: false } as const)

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={classNames('ui-icon', className)}
      {...a11y}
    >
      {GLYPHS[name]}
    </svg>
  )
}
