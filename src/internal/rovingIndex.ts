export interface RovingKeys {
  next: readonly string[]
  previous: readonly string[]
}

export function rovingIndex(key: string, current: number, count: number, keys: RovingKeys): number | undefined {
  if (keys.next.includes(key)) return (current + 1) % count
  if (keys.previous.includes(key)) return (current - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return undefined
}
