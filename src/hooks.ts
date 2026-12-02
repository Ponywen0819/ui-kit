import { useEffect, useState } from 'react'

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title
  }, [title])
}

export interface Fetched<T> {
  data?: T
  error?: Error
  loading: boolean
}

/** deps 變了就重新載入；前一次還沒回來的結果會被丟掉，不會蓋掉新的。 */
export function useFetch<T>(load: () => Promise<T>, deps: readonly unknown[]): Fetched<T> {
  const [state, setState] = useState<Fetched<T>>({ loading: true })
  /* oxlint-disable react-hooks/exhaustive-deps -- deps 由呼叫端給 */
  useEffect(() => {
    let live = true
    // oxlint-disable-next-line react/set-state-in-effect -- 換 deps 時要先回到載入中
    setState({ loading: true })
    load().then(
      (data) => live && setState({ data, loading: false }),
      (error: unknown) => live && setState({ error: error instanceof Error ? error : new Error(String(error)), loading: false }),
    )
    return () => {
      live = false
    }
  }, deps)
  /* oxlint-enable react-hooks/exhaustive-deps */
  return state
}
