import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ChipSelect,
  Field,
  ListItem,
  MenuButton,
  OverlayProvider,
  Page,
  Sheet,
  SideNav,
  SideNavLink,
  SwipeRow,
  TabBar,
  TabBarAction,
  type MenuItem,
} from '../index.js'

const Wrap = ({ children }: { children: ReactNode }) => <OverlayProvider>{children}</OverlayProvider>

describe('Field：單位後綴與錯誤訊息', () => {
  it('suffix 顯示在控制項旁，並用 aria-describedby 串給控制項', () => {
    render(
      <Field label="里程" suffix="km" hint="儀表板上的數字">
        {(p) => <input className="ui-input" {...p} />}
      </Field>,
    )
    const input = screen.getByLabelText('里程')
    const suffix = screen.getByText('km')
    expect(suffix).toHaveClass('ui-field-suffix')
    expect(suffix.closest('.ui-field-control')).toContainElement(input)
    expect(suffix.id).not.toBe('')
    expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(suffix.id)
    expect(input).toHaveAccessibleDescription(/km/)
    expect(input).toHaveAccessibleDescription(/儀表板上的數字/)
  })

  it('沒有 suffix 時不產生後綴元素', () => {
    const { container } = render(<Field label="備註">{(p) => <input {...p} />}</Field>)
    expect(container.querySelector('.ui-field-suffix')).toBeNull()
  })

  it('錯誤訊息是 role="alert"，出現時會被報讀', () => {
    function Host() {
      const [err, setErr] = useState<string | undefined>()
      return (
        <>
          <Field label="金額" suffix="元" error={err}>
            {(p) => <input {...p} />}
          </Field>
          <button type="button" onClick={() => setErr('請輸入金額')}>
            驗證
          </button>
        </>
      )
    }
    render(<Host />)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '驗證' }))
    expect(screen.getByRole('alert')).toHaveTextContent('請輸入金額')
    expect(screen.getByLabelText('金額')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('ChipSelect', () => {
  const options = [
    { value: 'oil', label: '機油' },
    { value: 'tire', label: '輪胎' },
    { value: 'brake', label: '煞車' },
  ] as const

  it('一組可切換的按鈕：aria-pressed 反映選取，點了呼叫 onToggle', async () => {
    const onToggle = vi.fn()
    render(<ChipSelect label="保養項目" options={options} selected={['tire']} onToggle={onToggle} />)
    const group = screen.getByRole('group', { name: '保養項目' })
    const buttons = Array.from(group.querySelectorAll('button'))
    expect(buttons.map((b) => b.textContent)).toEqual(['機油', '輪胎', '煞車'])
    expect(screen.getByRole('button', { name: '輪胎' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '機油' })).toHaveAttribute('aria-pressed', 'false')
    for (const b of buttons) expect(b).toHaveAttribute('type', 'button')
    await userEvent.click(screen.getByRole('button', { name: '煞車' }))
    expect(onToggle).toHaveBeenCalledWith('brake')
  })

  it('hinted 的項目多一個有名字的提示點', () => {
    render(
      <ChipSelect label="保養項目" options={options} selected={[]} onToggle={() => {}} hinted={['oil']} hintLabel="即將到期" />,
    )
    const oil = screen.getByRole('button', { name: /機油/ })
    expect(oil).toHaveClass('ui-chip-hinted')
    expect(oil.querySelector('.ui-chip-dot')).not.toBeNull()
    expect(screen.getByRole('img', { name: '即將到期' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '輪胎' }).querySelector('.ui-chip-dot')).toBeNull()
  })
})

describe('MenuButton', () => {
  function setup(items?: MenuItem[]) {
    const onFuel = vi.fn()
    const onMaint = vi.fn()
    const onExpense = vi.fn()
    render(
      <>
        <MenuButton
          label="新增紀錄"
          items={
            items ?? [
              { label: '⛽ 加油', onSelect: onFuel, shortcut: 'N' },
              { label: '🔧 保養維修', onSelect: onMaint },
              { label: '🧾 其他費用', onSelect: onExpense },
            ]
          }
        >
          ＋ 新增紀錄
        </MenuButton>
        <button type="button">outside</button>
      </>,
    )
    const trigger = screen.getByRole('button', { name: /新增紀錄/ })
    return { trigger, onFuel, onMaint, onExpense }
  }

  it('觸發按鈕宣告有選單，關著時沒有 menu', () => {
    const { trigger } = setup()
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveAttribute('type', 'button')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('點一下打開：menu 有名字、aria-controls 指到它，焦點在第一項', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    const menu = screen.getByRole('menu', { name: '新增紀錄' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger.getAttribute('aria-controls')).toBe(menu.id)
    const items = screen.getAllByRole('menuitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveFocus()
  })

  it('方向鍵在項目間移動並循環，Home／End 到頭尾', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    const items = screen.getAllByRole('menuitem')
    await userEvent.keyboard('{ArrowDown}')
    expect(items[1]).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(items[0]).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(items[2]).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(items[0]).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(items[2]).toHaveFocus()
  })

  it('選項目：呼叫 onSelect、關閉選單、焦點回到觸發按鈕', async () => {
    const { trigger, onMaint } = setup()
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('menuitem', { name: /保養維修/ }))
    expect(onMaint).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })

  it('Enter 選目前的項目', async () => {
    const { trigger, onExpense } = setup()
    await userEvent.click(trigger)
    await userEvent.keyboard('{End}{Enter}')
    expect(onExpense).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Esc 關閉並把焦點還給觸發按鈕', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('點外面關閉', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('button', { name: 'outside' }))
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Tab 離開時關閉', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    await userEvent.tab()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('在關著的觸發按鈕按 ↓ 打開到第一項、按 ↑ 打開到最後一項', async () => {
    const { trigger } = setup()
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getAllByRole('menuitem')[0]).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(trigger).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getAllByRole('menuitem')[2]).toHaveFocus()
  })

  it('再點一次觸發按鈕會關閉', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    await userEvent.click(trigger)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('shortcut 顯示成 <kbd> 並用 aria-keyshortcuts 宣告', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    const fuel = screen.getByRole('menuitem', { name: /加油/ })
    expect(fuel).toHaveAttribute('aria-keyshortcuts', 'N')
    const kbd = fuel.querySelector('kbd')
    expect(kbd).toHaveTextContent('N')
    expect(kbd).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('menuitem', { name: /保養維修/ })).not.toHaveAttribute('aria-keyshortcuts')
  })

  it('menuitem 不在 Tab 順序（roving focus 用方向鍵）', async () => {
    const { trigger } = setup()
    await userEvent.click(trigger)
    for (const item of screen.getAllByRole('menuitem')) expect(item).toHaveAttribute('tabindex', '-1')
  })
})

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
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    link.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(true)
    expect(onNavigate).toHaveBeenCalledWith('/stats')
  })

  it('Ctrl／Cmd／Shift 點擊或中鍵：交給瀏覽器（開新分頁）', () => {
    const { onNavigate } = setup()
    const link = screen.getByRole('link', { name: /統計/ })
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
      const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init })
      link.dispatchEvent(ev)
      expect(ev.defaultPrevented).toBe(false)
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

describe('Sheet 關閉動畫', () => {
  const originalMatchMedia = window.matchMedia
  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })

  function reduceMotion(on: boolean) {
    window.matchMedia = vi.fn((query: string) => ({
      matches: on && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia
  }

  function Host({ presentation }: { presentation?: 'sheet' | 'dialog' }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          open
        </button>
        <Sheet open={open} label="新增加油" presentation={presentation} onClose={() => setOpen(false)}>
          <p>表單內容</p>
          <button type="button" onClick={() => setOpen(false)}>
            儲存
          </button>
        </Sheet>
      </>
    )
  }

  it('關閉後先播退場動畫：DOM 還在但已經 inert、不給輔助科技，焦點立刻還給觸發按鈕', async () => {
    reduceMotion(false)
    render(<Host />, { wrapper: Wrap })
    const trigger = screen.getByRole('button', { name: 'open' })
    await userEvent.click(trigger)
    const sheet = document.querySelector('.ui-sheet') as HTMLElement
    expect(sheet).toHaveAttribute('data-state', 'open')

    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
    expect(trigger.closest('[inert]')).toBeNull()

    const closing = document.querySelector('.ui-sheet') as HTMLElement
    expect(closing).not.toBeNull()
    expect(closing).toHaveAttribute('data-state', 'closing')
    expect(closing.closest('[inert]')).not.toBeNull()
    expect(closing.closest('[aria-hidden="true"]')).not.toBeNull()

    fireEvent.animationEnd(closing)
    expect(document.querySelector('.ui-sheet')).toBeNull()
    expect(document.querySelector('.ui-overlay-root')).toBeNull()
  })

  it('沒收到 animationend 也會在短時間內移除（保險用的計時器）', async () => {
    reduceMotion(false)
    render(<Host />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(document.querySelector('.ui-sheet')).not.toBeNull()
    await waitFor(() => expect(document.querySelector('.ui-sheet')).toBeNull(), { timeout: 600 })
  })

  it('prefers-reduced-motion：直接移除，不播動畫', async () => {
    reduceMotion(true)
    render(<Host />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(document.querySelector('.ui-sheet')).toBeNull()
  })

  it('退場中又打開：回到正常開啟狀態（modal、焦點移入）', async () => {
    reduceMotion(false)
    render(<Host />, { wrapper: Wrap })
    const trigger = screen.getByRole('button', { name: 'open' })
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(document.querySelector('.ui-sheet')).toHaveAttribute('data-state', 'closing')
    await userEvent.click(trigger)
    const dlg = screen.getByRole('dialog', { name: '新增加油' })
    expect(document.querySelectorAll('.ui-sheet')).toHaveLength(1)
    expect(document.querySelector('.ui-sheet')).toHaveAttribute('data-state', 'open')
    expect(dlg).toContainElement(document.activeElement as HTMLElement)
    expect(trigger.closest('[inert]')).not.toBeNull()
  })

  it('dialog 模式也有退場狀態', async () => {
    reduceMotion(false)
    render(<Host presentation="dialog" />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    expect(document.querySelector('.ui-dialog')).toHaveAttribute('data-state', 'open')
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    const closing = document.querySelector('.ui-dialog') as HTMLElement
    expect(closing).toHaveAttribute('data-state', 'closing')
    fireEvent.animationEnd(closing)
    expect(document.querySelector('.ui-dialog')).toBeNull()
  })

  it('子元件的 animationend 冒泡上來不算退場結束', async () => {
    reduceMotion(false)
    render(<Host />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    fireEvent.animationEnd(screen.getByText('表單內容'))
    expect(document.querySelector('.ui-sheet')).toHaveAttribute('data-state', 'closing')
  })

  it('從沒打開過就不渲染任何東西', () => {
    render(<Host />, { wrapper: Wrap })
    expect(document.querySelector('.ui-sheet')).toBeNull()
    expect(document.querySelector('.ui-overlay-root')).toBeNull()
  })

  it('標頭加 data-sheet-drag 也能往下拖關閉', async () => {
    reduceMotion(true)
    const onClose = vi.fn()
    render(
      <Sheet open label="新增加油" onClose={onClose}>
        <header data-sheet-drag data-testid="hdr">
          <button type="button">取消</button>
        </header>
      </Sheet>,
      { wrapper: Wrap },
    )
    const hdr = screen.getByTestId('hdr')
    fireEvent.pointerDown(hdr, { clientY: 100, pointerId: 3 })
    fireEvent.pointerMove(hdr, { clientY: 180, pointerId: 3 })
    fireEvent.pointerMove(hdr, { clientY: 260, pointerId: 3 })
    fireEvent.pointerUp(hdr, { clientY: 260, pointerId: 3 })
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })
})

describe('SwipeRow：一次只開一列', () => {
  function setup() {
    render(
      <>
        <ul>
          <SwipeRow end={{ label: '刪除A', tone: 'danger', onTrigger: () => {} }}>
            <ListItem title="A" onClick={() => {}} />
          </SwipeRow>
          <SwipeRow end={{ label: '刪除B', tone: 'danger', onTrigger: () => {} }}>
            <ListItem title="B" onClick={() => {}} />
          </SwipeRow>
        </ul>
      </>,
    )
    const row = (name: string) => screen.getByRole('button', { name })
    const swipeOf = (name: string) => row(name).closest('.ui-swipe') as HTMLElement
    const drag = (name: string, dx: number) => {
      const el = row(name)
      fireEvent.pointerDown(el, { clientX: 200, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerMove(el, { clientX: 200 + dx / 2, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerMove(el, { clientX: 200 + dx, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerUp(el, { clientX: 200 + dx, clientY: 100, pointerId: 1, isPrimary: true })
    }
    return { row, swipeOf, drag }
  }

  it('打開 B 時 A 自動收起', () => {
    const { swipeOf, drag } = setup()
    drag('A', -70)
    expect(swipeOf('A')).toHaveAttribute('data-open', 'end')
    drag('B', -70)
    expect(swipeOf('B')).toHaveAttribute('data-open', 'end')
    expect(swipeOf('A')).not.toHaveAttribute('data-open')
  })

  it('A 開著時在 B 上按下就收起 A', () => {
    const { row, swipeOf, drag } = setup()
    drag('A', -70)
    expect(swipeOf('A')).toHaveAttribute('data-open', 'end')
    fireEvent.pointerDown(row('B'), { clientX: 50, clientY: 100, pointerId: 2, isPrimary: true })
    fireEvent.pointerUp(row('B'), { clientX: 50, clientY: 100, pointerId: 2, isPrimary: true })
    expect(swipeOf('A')).not.toHaveAttribute('data-open')
  })

  it('開著的列卸載後，其他列照常運作', () => {
    function Host() {
      const [showA, setShowA] = useState(true)
      return (
        <>
          <ul>
            {showA && (
              <SwipeRow end={{ label: '刪除A', onTrigger: () => {} }}>
                <ListItem title="A" onClick={() => {}} />
              </SwipeRow>
            )}
            <SwipeRow end={{ label: '刪除B', onTrigger: () => {} }}>
              <ListItem title="B" onClick={() => {}} />
            </SwipeRow>
          </ul>
          <button type="button" onClick={() => setShowA(false)}>
            hide
          </button>
        </>
      )
    }
    render(<Host />)
    const drag = (name: string) => {
      const el = screen.getByRole('button', { name })
      fireEvent.pointerDown(el, { clientX: 200, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerMove(el, { clientX: 165, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerMove(el, { clientX: 130, clientY: 100, pointerId: 1, isPrimary: true })
      fireEvent.pointerUp(el, { clientX: 130, clientY: 100, pointerId: 1, isPrimary: true })
    }
    drag('A')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'hide' }))
    })
    drag('B')
    expect(screen.getByRole('button', { name: 'B' }).closest('.ui-swipe')).toHaveAttribute('data-open', 'end')
  })
})

describe('Page：下拉更新不和 iOS 回彈疊在一起', () => {
  it('有 onRefresh 時內容區加上 ui-app-content-refresh（關掉原生回彈）', () => {
    const { container, rerender } = render(<Page onRefresh={() => Promise.resolve()}>內容</Page>)
    expect(container.querySelector('.ui-app-content')).toHaveClass('ui-app-content-refresh')
    rerender(<Page>內容</Page>)
    expect(container.querySelector('.ui-app-content')).not.toHaveClass('ui-app-content-refresh')
  })
})

describe('setPointerCapture 失敗也不中斷拖曳', () => {
  const original = Element.prototype.setPointerCapture
  afterEach(() => {
    Element.prototype.setPointerCapture = original
  })
  const errors: unknown[] = []
  const onError = (e: ErrorEvent) => {
    errors.push(e.error)
    e.preventDefault()
  }
  afterEach(() => {
    window.removeEventListener('error', onError)
    errors.length = 0
  })
  const throwing = () => {
    window.addEventListener('error', onError)
    Element.prototype.setPointerCapture = () => {
      throw new DOMException('No active pointer with the given id is found.', 'NotFoundError')
    }
  }

  it('SwipeRow 照樣滑開', () => {
    throwing()
    render(
      <ul>
        <SwipeRow end={{ label: '刪除', onTrigger: () => {} }}>
          <ListItem title="A" onClick={() => {}} />
        </SwipeRow>
      </ul>,
    )
    const el = screen.getByRole('button', { name: 'A' })
    fireEvent.pointerDown(el, { clientX: 200, clientY: 100, pointerId: 9, isPrimary: true })
    fireEvent.pointerMove(el, { clientX: 165, clientY: 100, pointerId: 9, isPrimary: true })
    fireEvent.pointerMove(el, { clientX: 130, clientY: 100, pointerId: 9, isPrimary: true })
    fireEvent.pointerUp(el, { clientX: 130, clientY: 100, pointerId: 9, isPrimary: true })
    expect(el.closest('.ui-swipe')).toHaveAttribute('data-open', 'end')
    expect(errors).toEqual([])
  })

  it('Sheet 照樣能往下拖關閉', async () => {
    throwing()
    const onClose = vi.fn()
    render(
      <Sheet open label="表單" onClose={onClose}>
        <p>內容</p>
      </Sheet>,
      { wrapper: Wrap },
    )
    const handle = screen.getByRole('button', { name: /展開|收合/ })
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 9 })
    fireEvent.pointerMove(handle, { clientY: 180, pointerId: 9 })
    fireEvent.pointerMove(handle, { clientY: 260, pointerId: 9 })
    fireEvent.pointerUp(handle, { clientY: 260, pointerId: 9 })
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    expect(errors).toEqual([])
  })
})
