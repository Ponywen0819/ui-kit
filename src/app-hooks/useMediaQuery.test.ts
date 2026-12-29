import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { stubMatchMedia } from '../../test/matchMedia.js'
import { matchesMedia, mediaUp, useMediaQuery } from '../index.js'

describe('useMediaQuery', () => {
  it('returns the current match and follows changes', () => {
    const media = stubMatchMedia(false)
    const { result } = renderHook(() => useMediaQuery(mediaUp('desktop')))
    expect(result.current).toBe(false)
    act(() => media.set(true))
    expect(result.current).toBe(true)
    act(() => media.set(false))
    expect(result.current).toBe(false)
    expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)')
  })

  it('removes its listener on unmount', () => {
    const media = stubMatchMedia(false)
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 992px)'))
    expect(media.listeners.size).toBe(1)
    unmount()
    expect(media.listeners.size).toBe(0)
  })

  it('matchesMedia: non-hook read for callbacks; false without matchMedia', () => {
    stubMatchMedia(true)
    expect(matchesMedia('(min-width: 992px)')).toBe(true)
    vi.stubGlobal('matchMedia', undefined)
    expect(matchesMedia('(min-width: 992px)')).toBe(false)
  })
})
