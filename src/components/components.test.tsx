import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from './AppShell'
import { Banner } from './Banner'
import { Button, buttonClass } from './Button'
import { Loading, Notice } from './Notice'
import { isChunkError, PageErrorBoundary } from './PageErrorBoundary'
import { ReaderShell } from './ReaderShell'
import { ThemeSelect } from './ThemeSelect'
import { MobileToc, Toc, type TocGroup } from './Toc'
import { useSectionNav } from './useSectionNav'

const root = document.documentElement

function Boom({ message }: { message: string }): never {
  throw new Error(message)
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  delete root.dataset.theme
  window.history.replaceState(null, '', '/')
})

describe('ThemeSelect', () => {
  it('沒有 data-theme → 顯示「自動」；有就反映出來', () => {
    const { unmount } = render(<ThemeSelect />)
    expect(screen.getByRole('combobox', { name: '配色' })).toHaveValue('auto')
    unmount()
    root.dataset.theme = 'dark'
    render(<ThemeSelect />)
    expect(screen.getByRole('combobox', { name: '配色' })).toHaveValue('dark')
  })

  it('改選項：data-theme 與 localStorage 都跟著變；選回「自動」就清掉', async () => {
    const onChange = vi.fn()
    render(<ThemeSelect onChange={onChange} />)
    const select = screen.getByRole('combobox', { name: '配色' })
    await userEvent.selectOptions(select, '深色')
    expect(root.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    await userEvent.selectOptions(select, '自動')
    expect(select).toHaveValue('auto')
    expect(root.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('theme')).toBeNull()
    expect(onChange.mock.calls).toEqual([['dark'], ['auto']])
  })

  it('文案與 storageKey 可以換', async () => {
    render(<ThemeSelect label="Theme" optionLabels={{ auto: 'System', light: 'Light', dark: 'Dark' }} storageKey="k" />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'Dark')
    expect(localStorage.getItem('k')).toBe('dark')
  })
})

describe('PageErrorBoundary', () => {
  it('分包載不到（新版接手清掉舊檔）：說明網頁已更新，給重新載入', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <PageErrorBoundary>
        <Boom message="Failed to fetch dynamically imported module: /assets/Page-abc.js" />
      </PageErrorBoundary>,
    )
    expect(screen.getByRole('heading', { name: '網頁已更新' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新載入' })).toHaveClass('ui-btn', 'ui-btn-primary')
  })

  it('其他錯誤：說畫面出錯；文案可換；onError 取代 console.error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}) // React 自己也會印
    const onError = vi.fn()
    render(
      <PageErrorBoundary labels={{ errorTitle: 'Oops' }} onError={onError}>
        <Boom message="x is undefined" />
      </PageErrorBoundary>,
    )
    expect(screen.getByRole('heading', { name: 'Oops' })).toBeInTheDocument()
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'x is undefined' }), expect.anything())
  })

  it('兩欄版面出錯：錯誤畫面放在 ReaderShell 裡，#content 還在', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <PageErrorBoundary reader>
        <Boom message="x" />
      </PageErrorBoundary>,
    )
    expect(document.getElementById('content')).toContainElement(screen.getByRole('heading', { name: '畫面出錯了' }))
  })

  it('isChunkError 認得各瀏覽器的訊息', () => {
    expect(isChunkError(new TypeError('Failed to fetch dynamically imported module: x'))).toBe(true) // Chrome
    expect(isChunkError(new TypeError('error loading dynamically imported module: x'))).toBe(true) // Firefox
    expect(isChunkError(new TypeError('Importing a module script failed.'))).toBe(true) // Safari
    expect(isChunkError(new TypeError('Failed to fetch'))).toBe(false)
    expect(isChunkError('nope')).toBe(false)
  })
})

describe('AppShell', () => {
  it('標頭：站名、導覽（有名稱）、預設放 ThemeSelect；單欄時卡片就是主要內容', () => {
    render(
      <AppShell brand="站名" nav={<a href="/a">A</a>}>
        <p>內文</p>
      </AppShell>,
    )
    const nav = screen.getByRole('navigation', { name: '主選單' })
    expect(nav).toHaveTextContent('站名')
    expect(screen.getByRole('link', { name: 'A' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '配色' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'content')
    expect(screen.getByRole('main')).toContainElement(screen.getByText('內文'))
  })

  it('end={null} 不放 ThemeSelect；可以放自己的東西', () => {
    const { unmount } = render(<AppShell end={null}>x</AppShell>)
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    unmount()
    render(<AppShell end={<button type="button">登出</button>}>x</AppShell>)
    expect(screen.getByRole('button', { name: '登出' })).toBeInTheDocument()
  })

  it('跳到主要內容：焦點移到內文，不改網址', async () => {
    render(<AppShell>x</AppShell>)
    await userEvent.click(screen.getByRole('link', { name: '跳到主要內容' }))
    expect(document.activeElement).toBe(screen.getByRole('main'))
    expect(window.location.hash).toBe('')
  })

  it('兩欄版面：主要內容 id 在 ReaderShell 的右欄（自訂 contentId 也一樣），跳過去也找得到', async () => {
    render(
      <AppShell layout="reader" contentId="main-body">
        <ReaderShell side={<p>左欄</p>}>右欄</ReaderShell>
      </AppShell>,
    )
    expect(screen.getByRole('main')).not.toHaveAttribute('id')
    const body = document.getElementById('main-body')!
    expect(body).toHaveTextContent('右欄')
    await userEvent.click(screen.getByRole('link', { name: '跳到主要內容' }))
    expect(document.activeElement).toBe(body)
  })

  it('換頁（pageKey 變了）就清掉錯誤畫面', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function App() {
      const [page, setPage] = useState('a')
      return (
        <AppShell pageKey={page} nav={<button type="button" onClick={() => setPage('b')}>去 b</button>}>
          {page === 'a' ? <Boom message="x" /> : <p>b 頁</p>}
        </AppShell>
      )
    }
    render(<App />)
    expect(screen.getByRole('heading', { name: '畫面出錯了' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '去 b' }))
    expect(screen.getByText('b 頁')).toBeInTheDocument()
  })
})

describe('Banner', () => {
  it('不是 live：沒內容就不畫', () => {
    const { container } = render(<Banner>{null}</Banner>)
    expect(container).toBeEmptyDOMElement()
  })

  it('live：沒內容也常駐 role=status（內容從無到有才會被唸）', () => {
    const { rerender } = render(<Banner live>{false}</Banner>)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    rerender(
      <Banner live tone="bad">
        離線中
      </Banner>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('離線中')
    expect(screen.getByRole('status')).toHaveClass('ui-banner', 'ui-banner-bad')
  })
})

describe('小元件', () => {
  it('Notice 設分頁標題；Loading 是 status', () => {
    render(
      <>
        <Notice title="找不到">沒有這一頁</Notice>
        <Loading />
      </>,
    )
    expect(document.title).toBe('找不到')
    expect(screen.getByRole('heading', { name: '找不到' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('載入中…')
  })

  it('Button 預設 type=button；buttonClass 給連結用', () => {
    render(<Button variant="danger">刪除</Button>)
    expect(screen.getByRole('button', { name: '刪除' })).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', { name: '刪除' })).toHaveClass('ui-btn', 'ui-btn-danger')
    expect(buttonClass()).toBe('ui-btn')
    expect(buttonClass('primary', 'wide')).toBe('ui-btn ui-btn-primary wide')
  })
})

/**
 * 點一下，回報元件有沒有 preventDefault。看完之後由 document 攔下預設動作：jsdom 真的會跳到 #hash，
 * 而且是排在之後才發生，會污染下一個測試開頁時的 hash。
 */
function clickUnprevented(el: Element, init: MouseEventInit): boolean {
  let prevented = true
  const check = (e: Event) => {
    prevented = e.defaultPrevented
    e.preventDefault()
  }
  document.addEventListener('click', check, { once: true })
  fireEvent.click(el, init)
  return !prevented
}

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

describe('目錄與 useSectionNav', () => {
  it('目前項標 aria-current；分組小標、次要資訊、title 都在', () => {
    render(<Reader />)
    const toc = screen.getByRole('navigation', { name: '目錄' })
    expect(toc).toHaveTextContent('第一組')
    const links = [...toc.querySelectorAll('a')]
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['true', null, null])
    expect(links[1]).toHaveTextContent('B 段 3 份')
    expect(links[1]).toHaveAttribute('title', 'B 段')
  })

  it('點目錄：改 #hash、目前項換過去、焦點移到那一段；該組第一段則移到組的小標', async () => {
    render(<Reader />)
    const toc = screen.getByRole('navigation', { name: '目錄' })
    await userEvent.click(toc.querySelectorAll('a')[1]!)
    expect(window.location.hash).toBe('#b')
    expect(toc.querySelectorAll('a')[1]).toHaveAttribute('aria-current', 'true')
    expect(document.activeElement).toHaveTextContent('B')
    await userEvent.click(toc.querySelectorAll('a')[0]!)
    expect(document.activeElement).toHaveTextContent('第一組')
  })

  it('帶修飾鍵（新分頁開）照舊，不攔', () => {
    render(<Reader />)
    const link = screen.getByRole('navigation', { name: '目錄' }).querySelectorAll('a')[2]!
    expect(clickUnprevented(link, { ctrlKey: true })).toBe(true)
    expect(window.location.hash).toBe('')
  })

  it('手機目錄：跳過去就收起來', async () => {
    render(<Reader />)
    const details = document.querySelector('details')!
    details.open = true
    const mobile = screen.getByRole('navigation', { name: '目錄（窄螢幕）', hidden: true })
    await userEvent.click(mobile.querySelectorAll('a')[2]!)
    expect(details.open).toBe(false)
    expect(window.location.hash).toBe('#c')
  })

  it('開頁時有 #hash：目前項就是它', () => {
    window.history.replaceState(null, '', '/#c')
    render(<Reader />)
    const links = screen.getByRole('navigation', { name: '目錄' }).querySelectorAll('a')
    expect(links[2]).toHaveAttribute('aria-current', 'true')
  })
})

describe('稽核後補的行為', () => {
  it('Banner：條件式的內容全都不成立也算空的（不是 live 就不畫）', () => {
    const offline = false
    const expiring = false
    const { container } = render(
      <Banner>
        {offline && '離線'}
        {expiring && '快到期'}
      </Banner>,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('Notice documentTitle={false} 不動分頁標題', () => {
    document.title = '原本的'
    render(<Notice title="別的" documentTitle={false} />)
    expect(document.title).toBe('原本的')
    expect(screen.getByRole('heading', { name: '別的' })).toBeInTheDocument()
  })

  it('Button 轉交 ref；AppShell 與 ReaderShell 收 className', () => {
    const ref = createRef<HTMLButtonElement>()
    const { container } = render(
      <AppShell className="mine" layout="reader" end={null}>
        <ReaderShell className="wide">
          <Button ref={ref}>按</Button>
        </ReaderShell>
      </AppShell>,
    )
    expect(ref.current).toBe(screen.getByRole('button', { name: '按' }))
    expect(container.querySelector('.ui-app')).toHaveClass('mine')
    expect(container.querySelector('.ui-reader')).toHaveClass('wide')
  })

  it('手機目錄：帶修飾鍵（新分頁開）不攔、目錄不收', () => {
    render(<Reader />)
    const details = document.querySelector('details')!
    details.open = true
    const mobile = screen.getByRole('navigation', { name: '目錄（窄螢幕）', hidden: true })
    expect(clickUnprevented(mobile.querySelectorAll('a')[1]!, { metaKey: true })).toBe(true)
    expect(details.open).toBe(true)
    expect(window.location.hash).toBe('')
  })

  it('scroll-spy：開頭越過視窗上方 30% 的最後一段是目前項；捲到底時是最後一段', async () => {
    const tops: Record<string, number> = { a: -400, b: 100, c: 600 } // 768 * 0.3 ≈ 230
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { top: tops[this.dataset.unit ?? ''] ?? 0, bottom: 0 } as DOMRect
    })
    const html = document.documentElement
    Object.defineProperty(html, 'scrollHeight', { configurable: true, value: 5000 })
    try {
      render(<Reader />)
      const current = () => screen.getByRole('navigation', { name: '目錄' }).querySelector('[aria-current="true"]')
      await act(async () => {
        window.dispatchEvent(new Event('scroll'))
        await new Promise((r) => requestAnimationFrame(r))
      })
      expect(current()).toHaveTextContent('B 段')
      Object.defineProperty(html, 'scrollHeight', { configurable: true, value: window.innerHeight })
      await act(async () => {
        window.dispatchEvent(new Event('scroll'))
        await new Promise((r) => requestAnimationFrame(r))
      })
      expect(current()).toHaveTextContent('C 段')
    } finally {
      delete (html as { scrollHeight?: number }).scrollHeight
    }
  })
})
