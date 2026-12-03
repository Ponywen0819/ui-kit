import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { matchesMedia, mediaUp, useMediaQuery } from '../index.js';

/** A controllable matchMedia: `set(true)` flips every query and fires change listeners. */
function fakeMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const original = window.matchMedia;
  window.matchMedia = vi.fn((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => listeners.delete(cb),
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  return {
    set(v: boolean) {
      matches = v;
      listeners.forEach((cb) => cb({ matches: v } as MediaQueryListEvent));
    },
    listeners,
    restore() {
      window.matchMedia = original;
    },
  };
}

let mm: ReturnType<typeof fakeMatchMedia> | null = null;
afterEach(() => {
  mm?.restore();
  mm = null;
});

describe('useMediaQuery', () => {
  it('returns the current match and follows changes', () => {
    mm = fakeMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery(mediaUp('desktop')));
    expect(result.current).toBe(false);
    act(() => mm!.set(true));
    expect(result.current).toBe(true);
    act(() => mm!.set(false));
    expect(result.current).toBe(false);
    expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)');
  });

  it('removes its listener on unmount', () => {
    mm = fakeMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 992px)'));
    expect(mm.listeners.size).toBe(1);
    unmount();
    expect(mm.listeners.size).toBe(0);
  });

  it('matchesMedia: non-hook read for callbacks; false without matchMedia', () => {
    mm = fakeMatchMedia(true);
    expect(matchesMedia('(min-width: 992px)')).toBe(true);
    mm.restore();
    const original = window.matchMedia;
    // @ts-expect-error jsdom without matchMedia
    delete window.matchMedia;
    expect(matchesMedia('(min-width: 992px)')).toBe(false);
    window.matchMedia = original;
    mm = null;
  });
});
