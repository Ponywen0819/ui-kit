import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OverlayProvider, Sheet, useActionSheet, useConfirm, useToast, type ActionSheetOptions, type ToastOptions } from '../index.js'

afterEach(() => {
  vi.useRealTimers()
})

function Wrap({ children }: { children: ReactNode }) {
  return (
    <OverlayProvider>
      <div id="app">{children}</div>
    </OverlayProvider>
  )
}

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
    render(<ToastButton opts="已儲存" />, { wrapper: Wrap })
    fireEvent.click(screen.getByRole('button', { name: 'show' }))
    expect(screen.getByRole('status')).toHaveTextContent('已儲存')
    act(() => vi.advanceTimersByTime(1900))
    expect(screen.queryByText('已儲存')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(200))
    expect(screen.queryByText('已儲存')).not.toBeInTheDocument()
  })

  it('danger 用 role=alert；tone 與位置變成 class', () => {
    render(<ToastButton opts={{ message: '失敗了', tone: 'danger', position: 'top' }} />, { wrapper: Wrap })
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
      wrapper: Wrap,
    })
    fireEvent.click(screen.getByRole('button', { name: 'show' }))
    act(() => vi.advanceTimersByTime(4000))
    await userEvent.click(screen.getByRole('button', { name: '復原' }))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('已刪除')).not.toBeInTheDocument()
  })

  it('沒有 OverlayProvider 時丟出看得懂的錯誤', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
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
    render(<Menu opts={opts(handler)} onResult={onResult} />, { wrapper: Wrap })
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
    render(<Menu opts={opts()} onResult={onResult} />, { wrapper: Wrap })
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
    render(<Menu opts={opts()} onResult={() => {}} />, { wrapper: Wrap })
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
    render(<Ask onResult={onResult} />, { wrapper: Wrap })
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
    render(<Ask onResult={() => {}} />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'ask' }))
    expect(screen.getByRole('button', { name: '繼續編輯' })).toHaveFocus()
  })
})

describe('Sheet', () => {
  function Host(props: { canClose?: () => boolean | Promise<boolean>; presentation?: 'sheet' | 'dialog'; onClosed?: () => void }) {
    const [open, setOpen] = useState(false)
    const [detent, setDetent] = useState<'large' | 'full'>('large')
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          open
        </button>
        <span data-testid="detent">{detent}</span>
        <Sheet
          open={open}
          label="新增加油"
          presentation={props.presentation}
          detent={detent}
          onDetentChange={setDetent}
          canClose={props.canClose}
          onClose={() => {
            setOpen(false)
            props.onClosed?.()
          }}
        >
          <input aria-label="里程" />
          <button type="button" onClick={() => setOpen(false)}>
            儲存
          </button>
        </Sheet>
      </>
    )
  }

  it('打開時是有名字的 modal dialog，焦點移進去；關掉後焦點回到觸發的按鈕', async () => {
    render(<Host />, { wrapper: Wrap })
    const trigger = screen.getByRole('button', { name: 'open' })
    await userEvent.click(trigger)
    const dlg = screen.getByRole('dialog', { name: '新增加油' })
    expect(dlg).toHaveAttribute('aria-modal', 'true')
    expect(dlg.closest('.ui-sheet')).toHaveClass('ui-sheet-large')
    expect(dlg).toContainElement(document.activeElement as HTMLElement)
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('Esc → 先問 canClose；false 就不關', async () => {
    const canClose = vi.fn(() => Promise.resolve(false))
    const onClosed = vi.fn()
    render(<Host canClose={canClose} onClosed={onClosed} />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canClose).toHaveBeenCalled())
    expect(onClosed).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('點背景 → canClose 為 true 就呼叫 onClose', async () => {
    const onClosed = vi.fn()
    render(<Host canClose={() => true} onClosed={onClosed} />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    fireEvent.click(document.querySelector('.ui-backdrop') as Element)
    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1))
  })

  it('把手：點一下在 large／full 之間切換；往下拖超過 120px 視同關閉', async () => {
    const onClosed = vi.fn()
    render(<Host onClosed={onClosed} />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    const handle = screen.getByRole('button', { name: /展開|收合/ })
    await userEvent.click(handle)
    expect(screen.getByTestId('detent')).toHaveTextContent('full')
    expect(document.querySelector('.ui-sheet')).toHaveClass('ui-sheet-full')
    await userEvent.click(handle)
    expect(screen.getByTestId('detent')).toHaveTextContent('large')

    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(handle, { clientY: 160, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientY: 160, pointerId: 1 })
    expect(onClosed).not.toHaveBeenCalled()

    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(handle, { clientY: 260, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientY: 260, pointerId: 1 })
    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1))
  })

  it('往上拖超過 60px：large → full', async () => {
    render(<Host />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    const handle = screen.getByRole('button', { name: /展開|收合/ })
    fireEvent.pointerDown(handle, { clientY: 300, pointerId: 1 })
    fireEvent.pointerMove(handle, { clientY: 200, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientY: 200, pointerId: 1 })
    expect(screen.getByTestId('detent')).toHaveTextContent('full')
  })

  it('presentation="dialog"：置中的對話框，沒有把手', async () => {
    render(<Host presentation="dialog" />, { wrapper: Wrap })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    expect(screen.getByRole('dialog', { name: '新增加油' }).closest('.ui-dialog')).not.toBeNull()
    expect(screen.queryByRole('button', { name: /展開|收合/ })).not.toBeInTheDocument()
  })
})
