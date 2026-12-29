import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { silenceReactErrorLog } from '../../../test/errors.js'
import { OverlayWrapper } from '../../../test/OverlayWrapper.js'
import { useActionSheet, useConfirm, useToast, type ActionSheetOptions, type ToastOptions } from '../../index.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('useToast', () => {
  function ToastButton({ opts }: { opts: string | ToastOptions }) {
    const toast = useToast()
    return (
      <button type="button" onClick={() => toast(opts)}>
        show
      </button>
    )
  }

  it('訊息出現在 live region，時間到自己消失（預設 2 秒）', () => {
    vi.useFakeTimers()
    render(<ToastButton opts="已儲存" />, { wrapper: OverlayWrapper })
    fireEvent.click(screen.getByRole('button', { name: 'show' }))
    expect(screen.getByRole('status')).toHaveTextContent('已儲存')
    act(() => vi.advanceTimersByTime(1900))
    expect(screen.queryByText('已儲存')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(200))
    expect(screen.queryByText('已儲存')).not.toBeInTheDocument()
  })

  it('danger 用 role=alert；tone 與位置變成 class', () => {
    render(<ToastButton opts={{ message: '失敗了', tone: 'danger', position: 'top' }} />, { wrapper: OverlayWrapper })
    fireEvent.click(screen.getByRole('button', { name: 'show' }))
    const t = screen.getByRole('alert')
    expect(t).toHaveTextContent('失敗了')
    expect(t.closest('.ui-toast')).toHaveClass('ui-toast-danger')
    expect(t.closest('.ui-toast-stack')).toHaveClass('ui-toast-top')
  })

  it('帶「復原」按鈕：按了呼叫 onClick 並收起；duration 可自訂', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const undo = vi.fn()
    render(<ToastButton opts={{ message: '已刪除', duration: 5000, action: { label: '復原', onClick: undo } }} />, {
      wrapper: OverlayWrapper,
    })
    fireEvent.click(screen.getByRole('button', { name: 'show' }))
    act(() => vi.advanceTimersByTime(4000))
    await userEvent.click(screen.getByRole('button', { name: '復原' }))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('已刪除')).not.toBeInTheDocument()
  })

  it('沒有 OverlayProvider 時丟出看得懂的錯誤', () => {
    silenceReactErrorLog()
    expect(() => render(<ToastButton opts="x" />)).toThrow(/OverlayProvider/)
  })
})

describe('useActionSheet', () => {
  function Menu({ opts, onResult }: { opts: ActionSheetOptions; onResult: (r: unknown) => void }) {
    const present = useActionSheet()
    return (
      <button type="button" onClick={() => void present(opts).then(onResult)}>
        menu
      </button>
    )
  }

  const opts = (handler = vi.fn()): ActionSheetOptions => ({
    header: '新增紀錄',
    subHeader: '選一種',
    buttons: [
      { text: '加油', handler },
      { text: '刪除', role: 'destructive' },
      { text: '取消', role: 'cancel' },
    ],
  })

  it('按選項：呼叫 handler、Promise 回傳那個按鈕、選單關閉', async () => {
    const handler = vi.fn()
    const onResult = vi.fn()
    render(<Menu opts={opts(handler)} onResult={onResult} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'menu' }))
    const dialog = screen.getByRole('dialog', { name: '新增紀錄' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveTextContent('選一種')
    expect(screen.getByRole('button', { name: '刪除' })).toHaveClass('ui-action-destructive')
    await userEvent.click(screen.getByRole('button', { name: '加油' }))
    expect(handler).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(expect.objectContaining({ text: '加油' })))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Esc 或點背景：回傳 null，焦點回到開啟它的按鈕', async () => {
    const onResult = vi.fn()
    render(<Menu opts={opts()} onResult={onResult} />, { wrapper: OverlayWrapper })
    const trigger = screen.getByRole('button', { name: 'menu' })
    await userEvent.click(trigger)
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(null))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await userEvent.click(trigger)
    fireEvent.click(document.querySelector('.ui-backdrop') as Element)
    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(2))
    expect(onResult).toHaveBeenLastCalledWith(null)
  })

  it('開著的時候背後的內容是 inert；Tab 不會跑出選單', async () => {
    render(<Menu opts={opts()} onResult={() => {}} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'menu' }))
    expect(document.getElementById('app')?.closest('[inert]')).not.toBeNull()
    const dialog = screen.getByRole('dialog')
    for (let i = 0; i < 6; i++) {
      await userEvent.tab()
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
    }
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.querySelector('[inert]')).toBeNull())
  })
})

describe('useConfirm', () => {
  function Ask({ onResult }: { onResult: (ok: boolean) => void }) {
    const confirm = useConfirm()
    return (
      <button
        type="button"
        onClick={() =>
          void confirm({ title: '要捨棄嗎？', message: '尚未儲存', confirmText: '捨棄', cancelText: '繼續編輯', destructive: true }).then(onResult)
        }
      >
        ask
      </button>
    )
  }

  it('alertdialog；確認 → true，取消／Esc → false', async () => {
    const onResult = vi.fn()
    render(<Ask onResult={onResult} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'ask' }))
    const dlg = screen.getByRole('alertdialog', { name: '要捨棄嗎？' })
    expect(dlg).toHaveAccessibleDescription('尚未儲存')
    expect(screen.getByRole('button', { name: '捨棄' })).toHaveClass('ui-btn-danger')
    await userEvent.click(screen.getByRole('button', { name: '捨棄' }))
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith(true))

    await userEvent.click(screen.getByRole('button', { name: 'ask' }))
    await userEvent.click(screen.getByRole('button', { name: '繼續編輯' }))
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith(false))

    await userEvent.click(screen.getByRole('button', { name: 'ask' }))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith(false))
    expect(onResult).toHaveBeenCalledTimes(3)
  })

  it('預設焦點在取消（破壞性動作不會被 Enter 誤觸）', async () => {
    render(<Ask onResult={() => {}} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'ask' }))
    expect(screen.getByRole('button', { name: '繼續編輯' })).toHaveFocus()
  })
})
