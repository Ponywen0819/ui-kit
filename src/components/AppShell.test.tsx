import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Boom, silenceReactErrorLog } from '../../test/errors.js'
import { AppShell, Button, ReaderShell } from '../index.js'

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
    silenceReactErrorLog()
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
})
