import type { ReactNode } from 'react'

export function classNames(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}

export function hasContent(node: ReactNode): boolean {
  return node != null && node !== '' && typeof node !== 'boolean'
}

export function toPercent(ratio: number): number {
  return Math.round(Math.min(1, Math.max(0, ratio)) * 100)
}
