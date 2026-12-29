import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useDocumentTitle, useFetch } from './index.js'

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useDocumentTitle', () => {
  it('設定並跟著換', () => {
    const { rerender } = renderHook(({ t }) => useDocumentTitle(t), { initialProps: { t: 'A' } })
    expect(document.title).toBe('A')
    rerender({ t: 'B' })
    expect(document.title).toBe('B')
  })
})

describe('useFetch', () => {
  it('載入中 → 有資料', async () => {
    const { result } = renderHook(() => useFetch(() => Promise.resolve(42), []))
    expect(result.current).toEqual({ loading: true })
    await waitFor(() => expect(result.current).toEqual({ data: 42, loading: false }))
  })

  it('失敗：不是 Error 的也包成 Error', async () => {
    const { result } = renderHook(() => useFetch(() => Promise.reject('boom'), []))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBeInstanceOf(Error)
    expect(result.current.error?.message).toBe('boom')
  })

  it('deps 變了：回到載入中；前一次較晚回來的結果被丟掉，不會蓋掉新的', async () => {
    const calls = { a: deferred<string>(), b: deferred<string>() }
    const { result, rerender } = renderHook(({ key }) => useFetch(() => calls[key].promise, [key]), {
      initialProps: { key: 'a' as 'a' | 'b' },
    })
    rerender({ key: 'b' })
    expect(result.current).toEqual({ loading: true })
    await act(async () => calls.b.resolve('新的'))
    expect(result.current).toEqual({ data: '新的', loading: false })
    await act(async () => calls.a.resolve('舊的'))
    expect(result.current.data).toBe('新的')
  })

  it('卸載後才回來：不更新（不會有 act 警告或錯誤）', async () => {
    const d = deferred<number>()
    const { result, unmount } = renderHook(() => useFetch(() => d.promise, []))
    unmount()
    await act(async () => d.resolve(1))
    expect(result.current).toEqual({ loading: true })
  })
})
