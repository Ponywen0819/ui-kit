import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { AppFrame, SiteHeader, TabBar, TabBarAction } from '../index.js'

describe('TabBar', () => {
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
})

describe('TabBarAction', () => {
  it('標籤列中間的主要按鈕：有名字、內容只給眼睛看、事件照傳', async () => {
    const onClick = vi.fn()
    const onPointerDown = vi.fn()
    render(
      <TabBar label="主選單">
        <TabBarAction label="新增紀錄" onClick={onClick} onPointerDown={onPointerDown} className="extra">
          ＋
        </TabBarAction>
      </TabBar>,
    )
    const btn = screen.getByRole('button', { name: '新增紀錄' })
    expect(btn).toHaveClass('ui-tab-action', 'extra')
    expect(btn).toHaveAttribute('type', 'button')
    const circle = btn.querySelector('.ui-tab-action-circle')
    expect(circle).toHaveTextContent('＋')
    expect(circle).toHaveAttribute('aria-hidden', 'true')
    await userEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onPointerDown).toHaveBeenCalled()
  })
})

describe('AppFrame', () => {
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
