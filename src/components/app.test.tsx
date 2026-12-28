import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { AppFrame, BackButton, HeaderButton, ListHeader, ListItem, Page, PageHeader, SiteHeader, SwipeRow, TabBar } from '../index.js'

describe('ListItem', () => {
  it('有 onClick：主要區域是按鈕（含 start、標題、副標、end）；trailing 在按鈕外面', async () => {
    const onClick = vi.fn()
    const onTrailing = vi.fn()
    render(
      <ul className="ui-list">
        <ListItem
          start={<span>⛽</span>}
          title="加油"
          subtitle="03/02 · 40 L"
          end={<span>$1,200</span>}
          trailing={
            <button type="button" onClick={onTrailing}>
              刪除
            </button>
          }
          onClick={onClick}
          detail
        />
      </ul>,
    )
    const main = screen.getByRole('button', { name: /加油/ })
    expect(main).toHaveClass('ui-item-main')
    expect(main).toHaveTextContent('03/02 · 40 L')
    expect(main).toHaveTextContent('$1,200')
    expect(main.closest('li')).toHaveClass('ui-item')
    expect(main.querySelector('.ui-item-detail')).not.toBeNull()
    const trailing = screen.getByRole('button', { name: '刪除' })
    expect(main).not.toContainElement(trailing)
    await userEvent.click(main)
    expect(onClick).toHaveBeenCalledTimes(1)
    await userEvent.click(trailing)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onTrailing).toHaveBeenCalledTimes(1)
  })

  it('沒有 onClick：不是按鈕', () => {
    render(
      <ul>
        <ListItem title="版本" end="v1.0" />
      </ul>,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('版本').closest('.ui-item-main')).not.toBeNull()
  })

  it('mainProps 會接到主要區域上（例如長按的 pointer handlers）', () => {
    const onPointerDown = vi.fn()
    render(
      <ul>
        <ListItem title="x" onClick={() => {}} mainProps={{ onPointerDown, className: 'no-callout' }} />
      </ul>,
    )
    const main = screen.getByRole('button', { name: 'x' })
    expect(main).toHaveClass('ui-item-main', 'no-callout')
    fireEvent.pointerDown(main)
    expect(onPointerDown).toHaveBeenCalled()
  })

  it('ListHeader 是 sticky 的分組標題', () => {
    render(<ListHeader>2026 年 3 月</ListHeader>)
    expect(screen.getByText('2026 年 3 月').closest('.ui-list-header')).not.toBeNull()
  })
})

describe('SwipeRow', () => {
  function setup(opts: { fullSwipe?: boolean } = {}) {
    const dup = vi.fn()
    const del = vi.fn()
    const rowClick = vi.fn()
    render(
      <ul>
        <SwipeRow
          start={{ label: '複製', tone: 'primary', onTrigger: dup, fullSwipe: opts.fullSwipe }}
          end={{ label: '刪除', tone: 'danger', onTrigger: del, fullSwipe: opts.fullSwipe }}
        >
          <ListItem title="紀錄" onClick={rowClick} />
        </SwipeRow>
      </ul>,
    )
    const row = screen.getByRole('button', { name: '紀錄' })
    const swipe = row.closest('.ui-swipe') as HTMLElement
    const drag = (dx: number, dy = 0) => {
      fireEvent.pointerDown(row, { clientX: 200, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerMove(row, { clientX: 200 + dx / 2, clientY: 100 + dy / 2, pointerId: 1, isPrimary: true })
      fireEvent.pointerMove(row, { clientX: 200 + dx, clientY: 100 + dy, pointerId: 1, isPrimary: true })
      fireEvent.pointerUp(row, { clientX: 200 + dx, clientY: 100 + dy, pointerId: 1, isPrimary: true })
    }
    return { dup, del, rowClick, row, swipe, drag }
  }

  it('關著時動作按鈕不在 Tab 順序、也不給輔助科技', () => {
    const { swipe } = setup()
    for (const btn of swipe.querySelectorAll('.ui-swipe-action')) {
      expect(btn.closest('[aria-hidden="true"], [inert]')).not.toBeNull()
    }
  })

  it('往左拖一點：停在打開，露出「刪除」；按了觸發並關回去', async () => {
    const { del, swipe, drag } = setup()
    drag(-70)
    expect(swipe).toHaveAttribute('data-open', 'end')
    const btn = screen.getByRole('button', { name: '刪除' })
    await userEvent.click(btn)
    expect(del).toHaveBeenCalledTimes(1)
    expect(swipe).not.toHaveAttribute('data-open')
  })

  it('往右拖：露出開頭的動作', () => {
    const { swipe, drag } = setup()
    drag(70)
    expect(swipe).toHaveAttribute('data-open', 'start')
    expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument()
  })

  it('拖太短（< 40px）彈回去，不打開', () => {
    const { swipe, drag } = setup()
    drag(-20)
    expect(swipe).not.toHaveAttribute('data-open')
  })

  it('fullSwipe：一路拖過 180px 直接觸發', () => {
    const { dup, del, drag } = setup({ fullSwipe: true })
    drag(-220)
    expect(del).toHaveBeenCalledTimes(1)
    drag(220)
    expect(dup).toHaveBeenCalledTimes(1)
  })

  it('沒開 fullSwipe 時拖很遠也只是打開', () => {
    const { del, swipe, drag } = setup()
    drag(-220)
    expect(del).not.toHaveBeenCalled()
    expect(swipe).toHaveAttribute('data-open', 'end')
  })

  it('拖完不會順便觸發列的 click；打開時點列本身只會關起來', async () => {
    const { rowClick, row, swipe, drag } = setup()
    drag(-70)
    fireEvent.click(row)
    expect(rowClick).not.toHaveBeenCalled()
    await userEvent.click(row)
    expect(swipe).not.toHaveAttribute('data-open')
    expect(rowClick).not.toHaveBeenCalled()
    await userEvent.click(row)
    expect(rowClick).toHaveBeenCalledTimes(1)
  })

  it('垂直移動（捲動）不會打開', () => {
    const { swipe, drag } = setup()
    drag(-30, 80)
    expect(swipe).not.toHaveAttribute('data-open')
  })
})

describe('PageHeader、Page', () => {
  it('h1 標題、左右按鈕、第二列', async () => {
    const back = vi.fn()
    render(
      <Page
        header={
          <PageHeader
            title="紀錄"
            start={<BackButton onClick={back} />}
            end={<HeaderButton onClick={() => {}}>加入行事曆</HeaderButton>}
          >
            <div>segment</div>
          </PageHeader>
        }
      >
        <p>內容</p>
      </Page>,
    )
    expect(screen.getByRole('heading', { level: 1, name: '紀錄' })).toBeInTheDocument()
    const backBtn = screen.getByRole('button', { name: '返回' })
    expect(backBtn).toHaveClass('ui-header-btn')
    await userEvent.click(backBtn)
    expect(back).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '加入行事曆' })).toHaveClass('ui-header-btn')
    expect(screen.getByText('segment').closest('.ui-page-header-row2')).not.toBeNull()
    expect(screen.getByText('內容').closest('.ui-app-content')).not.toBeNull()
    expect(screen.getByText('內容').closest('.ui-app-page')).not.toBeNull()
  })

  it('BackButton 的文字可以換', () => {
    render(<BackButton label="首頁" onClick={() => {}} />)
    expect(screen.getByRole('button', { name: '首頁' })).toBeInTheDocument()
  })

  it('onRefresh：在頂端往下拉超過 70px 觸發，完成前顯示轉圈', async () => {
    let finish: () => void = () => {}
    const onRefresh = vi.fn(() => new Promise<void>((r) => (finish = r)))
    render(
      <Page onRefresh={onRefresh}>
        <p>內容</p>
      </Page>,
    )
    const content = screen.getByText('內容').closest('.ui-app-content') as HTMLElement
    const pull = (dy: number) => {
      fireEvent.touchStart(content, { touches: [{ clientX: 0, clientY: 100 }] })
      fireEvent.touchMove(content, { touches: [{ clientX: 0, clientY: 100 + dy / 2 }] })
      fireEvent.touchMove(content, { touches: [{ clientX: 0, clientY: 100 + dy }] })
      fireEvent.touchEnd(content, { changedTouches: [{ clientX: 0, clientY: 100 + dy }] })
    }
    pull(40)
    expect(onRefresh).not.toHaveBeenCalled()
    pull(160)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status', { name: '更新中' })).toBeInTheDocument()
    await act(async () => finish())
    await waitFor(() => expect(screen.queryByRole('status', { name: '更新中' })).not.toBeInTheDocument())
  })

  it('不在頂端（scrollTop > 0）時往下拉不會觸發', () => {
    const onRefresh = vi.fn(() => Promise.resolve())
    render(
      <Page onRefresh={onRefresh}>
        <p>內容</p>
      </Page>,
    )
    const content = screen.getByText('內容').closest('.ui-app-content') as HTMLElement
    content.scrollTop = 50
    fireEvent.touchStart(content, { touches: [{ clientX: 0, clientY: 100 }] })
    fireEvent.touchMove(content, { touches: [{ clientX: 0, clientY: 300 }] })
    fireEvent.touchEnd(content, { changedTouches: [{ clientX: 0, clientY: 300 }] })
    expect(onRefresh).not.toHaveBeenCalled()
  })
})

describe('TabBar、AppFrame', () => {
  it('寬螢幕給 header 時用頂端導覽取代側欄，窄螢幕只有標籤列，<main> 不重新掛載', () => {
    const ui = (wide: boolean) => (
      <AppFrame
        wide={wide}
        header={<SiteHeader brand="站名" nav={<a href="/a">甲</a>} navLabel="主要" end="右" />}
        sideNav={<nav aria-label="側欄" />}
        tabBar={<TabBar label="分頁">tabs</TabBar>}
      >
        內容
      </AppFrame>
    )
    const { rerender, container } = render(ui(true))
    const main = screen.getByRole('main')
    expect(screen.getByRole('navigation', { name: '主要' })).toHaveTextContent('站名甲右')
    expect(screen.queryByRole('navigation', { name: '側欄' })).toBeNull()
    expect(container.firstChild).toHaveClass('ui-frame-wide', 'ui-frame-top')
    rerender(ui(false))
    expect(screen.queryByRole('navigation', { name: '主要' })).toBeNull()
    expect(screen.getByRole('navigation', { name: '分頁' })).toBeInTheDocument()
    expect(container.firstChild).not.toHaveClass('ui-frame-top')
    expect(screen.getByRole('main')).toBe(main)
  })

  it('TabBar 是有名字的 nav', () => {
    render(
      <TabBar label="主要">
        <a className="ui-tab" href="/home" aria-current="page">
          首頁
        </a>
      </TabBar>,
    )
    expect(screen.getByRole('navigation', { name: '主要' })).toHaveClass('ui-tabbar')
  })

  it('窄：主內容＋底部 tab bar；寬：側欄＋主內容。切換時主內容不會重新掛載', () => {
    const mounts = vi.fn()
    function Content() {
      useEffect(() => mounts(), [])
      return <p>內容</p>
    }
    function Demo() {
      const [wide, setWide] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setWide((w) => !w)}>
            toggle
          </button>
          <AppFrame wide={wide} sideNav={<nav aria-label="側欄" />} tabBar={<TabBar label="分頁">tabs</TabBar>}>
            <Content />
          </AppFrame>
        </>
      )
    }
    render(<Demo />)
    const frame = document.querySelector('.ui-frame') as HTMLElement
    expect(frame).toHaveClass('ui-frame-tabs')
    expect(screen.getByRole('navigation', { name: '分頁' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: '側欄' })).not.toBeInTheDocument()
    expect(screen.getByText('內容').closest('main.ui-frame-main')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))
    expect(frame).toHaveClass('ui-frame-wide')
    expect(screen.getByRole('navigation', { name: '側欄' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: '分頁' })).not.toBeInTheDocument()
    expect(mounts).toHaveBeenCalledTimes(1)
  })
})

describe('SiteHeader 的入口連結', () => {
  it('給 portal 時站名前面有回入口的連結，而且不算導覽項', () => {
    const { container } = render(
      <SiteHeader portal={{ href: 'https://home.example/', label: '入口' }} brand="站名" nav={<a href="/a">甲</a>} />,
    )
    const link = screen.getByRole('link', { name: '回到 入口' })
    expect(link).toHaveAttribute('href', 'https://home.example/')
    expect(link.closest('.ui-brand')).toHaveTextContent('站名')
    expect(container.querySelectorAll('.ui-header-nav > a')).toHaveLength(1)
  })

  it('沒給 portal 時沒有這個連結', () => {
    render(<SiteHeader brand="站名" />)
    expect(screen.queryByRole('link')).toBeNull()
  })
})
