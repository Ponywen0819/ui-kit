import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { MobileToc, ReaderShell, Toc, useSectionNav, type TocGroup } from '../index.js'

afterEach(() => {
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

const GROUPS: TocGroup[] = [
  { label: '第一組', items: [{ id: 'a', label: 'A 段' }, { id: 'b', label: 'B 段', meta: '3 份' }] },
  { items: [{ id: 'c', label: 'C 段' }] },
]

function Reader() {
  const rootRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const { activeId, onLinkClick } = useSectionNav(['a', 'b', 'c'], rootRef, navRef)
  return (
    <ReaderShell ref={rootRef} side={<Toc ref={navRef} label="目錄" groups={GROUPS} activeId={activeId} onLinkClick={onLinkClick} />}>
      <MobileToc label="目錄（窄螢幕）" groups={GROUPS} onLinkClick={onLinkClick} />
      <h2 data-unit-group tabIndex={-1}>
        第一組
      </h2>
      <section data-unit="a" tabIndex={-1}>
        A
      </section>
      <section data-unit="b" tabIndex={-1}>
        B
      </section>
      <section data-unit="c" tabIndex={-1}>
        C
      </section>
    </ReaderShell>
  )
}

const toc = () => screen.getByRole('navigation', { name: '目錄' })
const tocLinks = () => [...toc().querySelectorAll('a')]

function openMobileToc() {
  const details = document.querySelector('details')!
  details.open = true
  const mobileToc = screen.getByRole('navigation', { name: '目錄（窄螢幕）', hidden: true })
  return { details, links: [...mobileToc.querySelectorAll('a')] }
}

/**
 * 點一下，回報元件有沒有 preventDefault。看完之後由 document 攔下預設動作：jsdom 真的會跳到 #hash，
 * 而且是排在之後才發生，會污染下一個測試開頁時的 hash。
 */
function clickIsLeftToBrowser(link: Element, init: MouseEventInit): boolean {
  let handledByComponent = true
  const recordThenStopJsdomNavigation = (event: Event) => {
    handledByComponent = event.defaultPrevented
    event.preventDefault()
  }
  document.addEventListener('click', recordThenStopJsdomNavigation, { once: true })
  fireEvent.click(link, init)
  return !handledByComponent
}

describe('Toc、MobileToc 與 useSectionNav', () => {
  it('目前項標 aria-current；分組小標、次要資訊、title 都在', () => {
    render(<Reader />)
    expect(toc()).toHaveTextContent('第一組')
    const links = tocLinks()
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['true', null, null])
    expect(links[1]).toHaveTextContent('B 段 3 份')
    expect(links[1]).toHaveAttribute('title', 'B 段')
  })

  it('點目錄：改 #hash、目前項換過去、焦點移到那一段；該組第一段則移到組的小標', async () => {
    render(<Reader />)
    await userEvent.click(tocLinks()[1]!)
    expect(window.location.hash).toBe('#b')
    expect(tocLinks()[1]).toHaveAttribute('aria-current', 'true')
    expect(document.activeElement).toHaveTextContent('B')
    await userEvent.click(tocLinks()[0]!)
    expect(document.activeElement).toHaveTextContent('第一組')
  })

  it('帶修飾鍵（新分頁開）照舊，不攔', () => {
    render(<Reader />)
    expect(clickIsLeftToBrowser(tocLinks()[2]!, { ctrlKey: true })).toBe(true)
    expect(window.location.hash).toBe('')
  })

  it('手機目錄：跳過去就收起來', async () => {
    render(<Reader />)
    const { details, links } = openMobileToc()
    await userEvent.click(links[2]!)
    expect(details.open).toBe(false)
    expect(window.location.hash).toBe('#c')
  })

  it('手機目錄：帶修飾鍵（新分頁開）不攔、目錄不收', () => {
    render(<Reader />)
    const { details, links } = openMobileToc()
    expect(clickIsLeftToBrowser(links[1]!, { metaKey: true })).toBe(true)
    expect(details.open).toBe(true)
    expect(window.location.hash).toBe('')
  })

  it('開頁時有 #hash：目前項就是它', () => {
    window.history.replaceState(null, '', '/#c')
    render(<Reader />)
    expect(tocLinks()[2]).toHaveAttribute('aria-current', 'true')
  })
})

describe('useSectionNav 的 scroll-spy', () => {
  function placeSections(tops: Record<string, number>) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { top: tops[this.dataset.unit ?? ''] ?? 0, bottom: 0 } as DOMRect
    })
  }

  function setPageHeight(value: number) {
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value })
  }

  function restorePageHeight() {
    delete (document.documentElement as { scrollHeight?: number }).scrollHeight
  }

  async function scroll() {
    await act(async () => {
      window.dispatchEvent(new Event('scroll'))
      await new Promise((r) => requestAnimationFrame(r))
    })
  }

  it('scroll-spy：開頭越過視窗上方 30% 的最後一段是目前項；捲到底時是最後一段', async () => {
    const spyLine = window.innerHeight * 0.3
    placeSections({ a: spyLine - 630, b: spyLine - 130, c: spyLine + 370 })
    onTestFinished(restorePageHeight)
    const currentLink = () => toc().querySelector('[aria-current="true"]')

    setPageHeight(5000)
    render(<Reader />)
    await scroll()
    expect(currentLink()).toHaveTextContent('B 段')

    setPageHeight(window.innerHeight)
    await scroll()
    expect(currentLink()).toHaveTextContent('C 段')
  })
})
