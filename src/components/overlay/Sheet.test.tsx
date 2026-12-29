import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { stubMatchMedia } from '../../../test/matchMedia.js'
import { OverlayWrapper } from '../../../test/OverlayWrapper.js'
import { drag, failPointerCapture, stubPointerCapture } from '../../../test/pointer.js'
import { Sheet } from '../../index.js'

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
        <p>表單內容</p>
        <input aria-label="里程" />
        <button type="button" onClick={() => setOpen(false)}>
          儲存
        </button>
      </Sheet>
    </>
  )
}

const stubReducedMotion = (reduced: boolean) => stubMatchMedia(reduced, 'prefers-reduced-motion')
const getHandle = () => screen.getByRole('button', { name: /展開|收合/ })
const DRAG_DOWN_TO_CLOSE: Parameters<typeof drag>[1] = [{ clientY: 100 }, { clientY: 180 }, { clientY: 260 }]

describe('Sheet', () => {
  it('打開時是有名字的 modal dialog，焦點移進去；關掉後焦點回到觸發的按鈕', async () => {
    render(<Host />, { wrapper: OverlayWrapper })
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
    render(<Host canClose={canClose} onClosed={onClosed} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canClose).toHaveBeenCalled())
    expect(onClosed).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('點背景 → canClose 為 true 就呼叫 onClose', async () => {
    const onClosed = vi.fn()
    render(<Host canClose={() => true} onClosed={onClosed} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    fireEvent.click(document.querySelector('.ui-backdrop') as Element)
    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1))
  })

  it('presentation="dialog"：置中的對話框，沒有把手', async () => {
    render(<Host presentation="dialog" />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    expect(screen.getByRole('dialog', { name: '新增加油' }).closest('.ui-dialog')).not.toBeNull()
    expect(screen.queryByRole('button', { name: /展開|收合/ })).not.toBeInTheDocument()
  })

  it('從沒打開過就不渲染任何東西', () => {
    render(<Host />, { wrapper: OverlayWrapper })
    expect(document.querySelector('.ui-sheet')).toBeNull()
    expect(document.querySelector('.ui-overlay-root')).toBeNull()
  })
})

describe('Sheet 的拖曳', () => {
  it('把手：點一下在 large／full 之間切換；往下拖超過 120px 視同關閉', async () => {
    const onClosed = vi.fn()
    render(<Host onClosed={onClosed} />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    const handle = getHandle()
    await userEvent.click(handle)
    expect(screen.getByTestId('detent')).toHaveTextContent('full')
    expect(document.querySelector('.ui-sheet')).toHaveClass('ui-sheet-full')
    await userEvent.click(handle)
    expect(screen.getByTestId('detent')).toHaveTextContent('large')

    drag(handle, [{ clientY: 100 }, { clientY: 160 }])
    expect(onClosed).not.toHaveBeenCalled()

    drag(handle, [{ clientY: 100 }, { clientY: 260 }])
    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1))
  })

  it('往上拖超過 60px：large → full', async () => {
    render(<Host />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    drag(getHandle(), [{ clientY: 300 }, { clientY: 200 }])
    expect(screen.getByTestId('detent')).toHaveTextContent('full')
  })

  it('只是點一下（沒移動）不會 setPointerCapture，按鈕照常收到 click', async () => {
    const capture = vi.fn()
    stubPointerCapture(capture)
    const onCancel = vi.fn()
    render(
      <Sheet open label="表單" onClose={() => {}}>
        <div data-sheet-drag>
          <button type="button" onClick={onCancel}>
            取消
          </button>
        </div>
      </Sheet>,
      { wrapper: OverlayWrapper },
    )
    await userEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(capture).not.toHaveBeenCalled()
  })

  it('真的往下拖（超過幾 px）才 capture', () => {
    const capture = vi.fn()
    stubPointerCapture(capture)
    render(
      <Sheet open label="表單" onClose={() => {}}>
        <div data-sheet-drag data-testid="drag">
          標頭
        </div>
      </Sheet>,
      { wrapper: OverlayWrapper },
    )
    const header = screen.getByTestId('drag')
    fireEvent.pointerDown(header, { clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(header, { clientY: 130, pointerId: 1 })
    expect(capture).toHaveBeenCalled()
    fireEvent.pointerUp(header, { clientY: 130, pointerId: 1 })
  })

  it('標頭加 data-sheet-drag 也能往下拖關閉', async () => {
    stubReducedMotion(true)
    const onClose = vi.fn()
    render(
      <Sheet open label="新增加油" onClose={onClose}>
        <header data-sheet-drag data-testid="hdr">
          <button type="button">取消</button>
        </header>
      </Sheet>,
      { wrapper: OverlayWrapper },
    )
    drag(screen.getByTestId('hdr'), DRAG_DOWN_TO_CLOSE)
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  it('拖過關閉距離但父層沒有關：再點一下把手就回到原位', async () => {
    render(<Sheet open onClose={() => {}} label="表單" />)
    const handle = screen.getByRole('button', { name: '展開' })
    const sheet = handle.closest<HTMLElement>('.ui-sheet')!
    drag(handle, [{ clientY: 100 }, { clientY: 250 }])
    await waitFor(() => expect(sheet.style.transform).toBe('translateY(150px)'))
    drag(handle, [{ clientY: 250 }])
    expect(sheet.style.transform).toBe('')
  })

  describe('setPointerCapture 失敗時', () => {
    it('Sheet 照樣能往下拖關閉', async () => {
      const uncaughtErrors = failPointerCapture()
      const onClose = vi.fn()
      render(
        <Sheet open label="表單" onClose={onClose}>
          <p>內容</p>
        </Sheet>,
        { wrapper: OverlayWrapper },
      )
      drag(getHandle(), DRAG_DOWN_TO_CLOSE)
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
      expect(uncaughtErrors).toEqual([])
    })
  })
})

describe('Sheet 的關閉動畫', () => {
  it('關閉後先播退場動畫：DOM 還在但已經 inert、不給輔助科技，焦點立刻還給觸發按鈕', async () => {
    stubReducedMotion(false)
    render(<Host />, { wrapper: OverlayWrapper })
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
    stubReducedMotion(false)
    render(<Host />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(document.querySelector('.ui-sheet')).not.toBeNull()
    await waitFor(() => expect(document.querySelector('.ui-sheet')).toBeNull(), { timeout: 600 })
  })

  it('prefers-reduced-motion：直接移除，不播動畫', async () => {
    stubReducedMotion(true)
    render(<Host />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    expect(document.querySelector('.ui-sheet')).toBeNull()
  })

  it('退場中又打開：回到正常開啟狀態（modal、焦點移入）', async () => {
    stubReducedMotion(false)
    render(<Host />, { wrapper: OverlayWrapper })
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
    stubReducedMotion(false)
    render(<Host presentation="dialog" />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    expect(document.querySelector('.ui-dialog')).toHaveAttribute('data-state', 'open')
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    const closing = document.querySelector('.ui-dialog') as HTMLElement
    expect(closing).toHaveAttribute('data-state', 'closing')
    fireEvent.animationEnd(closing)
    expect(document.querySelector('.ui-dialog')).toBeNull()
  })

  it('子元件的 animationend 冒泡上來不算退場結束', async () => {
    stubReducedMotion(false)
    render(<Host />, { wrapper: OverlayWrapper })
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(screen.getByRole('button', { name: '儲存' }))
    fireEvent.animationEnd(screen.getByText('表單內容'))
    expect(document.querySelector('.ui-sheet')).toHaveAttribute('data-state', 'closing')
  })

  it('退場中的 Sheet 和另一個 Sheet 同時打開：後開的那個可以操作', () => {
    const sheets = (firstOpen: boolean, secondOpen: boolean) => (
      <>
        <Sheet open={firstOpen} onClose={() => {}} label="第一個" />
        <Sheet open={secondOpen} onClose={() => {}} label="第二個" />
      </>
    )
    const { rerender } = render(sheets(false, true))
    rerender(sheets(false, false))
    rerender(sheets(true, true))
    expect(screen.getByLabelText('第二個').closest('.ui-overlay-root')).not.toHaveAttribute('inert')
  })
})
