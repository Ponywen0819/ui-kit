import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SideNav, SideNavLink } from '../index.js'

function dispatchClick(link: Element, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init })
  link.dispatchEvent(event)
  return event
}

describe('SideNav、SideNavLink', () => {
  function setup() {
    const onNavigate = vi.fn()
    render(
      <SideNav label="主要導覽" header={<div>車輛記錄</div>} footer={<span>已同步</span>}>
        <SideNavLink href="/" icon="home" onNavigate={onNavigate}>
          首頁
        </SideNavLink>
        <SideNavLink href="/stats" current shortcut="G S" title="統計（G S）" onNavigate={onNavigate}>
          統計
        </SideNavLink>
      </SideNav>,
    )
    return { onNavigate }
  }

  it('nav 有名字，header／footer 都在裡面，連結放在清單裡', () => {
    setup()
    const nav = screen.getByRole('navigation', { name: '主要導覽' })
    expect(nav).toHaveClass('ui-sidenav')
    expect(nav).toHaveTextContent('車輛記錄')
    expect(nav).toHaveTextContent('已同步')
    const links = screen.getAllByRole('link')
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/', '/stats'])
    for (const a of links) expect(a.closest('li')?.parentElement?.tagName).toBe('UL')
  })

  it('current 標成 aria-current="page"', () => {
    setup()
    expect(screen.getByRole('link', { name: /統計/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /首頁/ })).not.toHaveAttribute('aria-current')
  })

  it('一般左鍵點擊：攔下預設導覽並呼叫 onNavigate(href)', () => {
    const { onNavigate } = setup()
    const link = screen.getByRole('link', { name: /統計/ })
    expect(dispatchClick(link).defaultPrevented).toBe(true)
    expect(onNavigate).toHaveBeenCalledWith('/stats')
  })

  it('Ctrl／Cmd／Shift 點擊或中鍵：交給瀏覽器（開新分頁）', () => {
    const { onNavigate } = setup()
    const link = screen.getByRole('link', { name: /統計/ })
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
      expect(dispatchClick(link, init).defaultPrevented).toBe(false)
    }
    expect(onNavigate).not.toHaveBeenCalled()
  })

  it('shortcut 是給眼睛看的 <kbd>（aria-hidden），其他 anchor 屬性照樣傳下去', () => {
    setup()
    const link = screen.getByRole('link', { name: /統計/ })
    expect(link).toHaveAttribute('title', '統計（G S）')
    const kbd = link.querySelector('kbd')
    expect(kbd).toHaveTextContent('G S')
    expect(kbd).toHaveAttribute('aria-hidden', 'true')
    expect(link).toHaveAccessibleName('統計')
  })

  it('有 icon 時畫出圖示', () => {
    setup()
    expect(screen.getByRole('link', { name: /首頁/ }).querySelector('.ui-icon')).not.toBeNull()
  })
})
