import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MenuButton } from '../index.js'

describe('MenuButton', () => {
  function setup() {
    const onMaint = vi.fn()
    const onExpense = vi.fn()
    render(
      <>
        <MenuButton
          label="新增紀錄"
          items={[
            { label: '⛽ 加油', onSelect: () => {}, shortcut: 'N' },
            { label: '🔧 保養維修', onSelect: onMaint },
            { label: '🧾 其他費用', onSelect: onExpense },
          ]}
        >
          ＋ 新增紀錄
        </MenuButton>
        <button type="button">outside</button>
      </>,
    )
    const trigger = screen.getByRole('button', { name: /新增紀錄/ })
    return { trigger, onMaint, onExpense }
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
