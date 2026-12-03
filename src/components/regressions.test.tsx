// 在真的瀏覽器裡試用 car-record 時抓到的問題
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ListItem, OverlayProvider, Sheet, SwipeRow } from '../index.js'

const proto = Element.prototype as unknown as { setPointerCapture?: (id: number) => void }
const original = proto.setPointerCapture
afterEach(() => {
  proto.setPointerCapture = original
})

describe('Sheet：可拖曳區裡的按鈕', () => {
  it('只是點一下（沒移動）不會 setPointerCapture，按鈕照常收到 click', async () => {
    // 瀏覽器裡 pointerdown 就 capture 的話，click 會被改送到拖曳區，按鈕永遠按不到
    const capture = vi.fn()
    proto.setPointerCapture = capture
    const onCancel = vi.fn()
    render(
      <OverlayProvider>
        <Sheet open label="表單" onClose={() => {}}>
          <div data-sheet-drag>
            <button type="button" onClick={onCancel}>
              取消
            </button>
          </div>
        </Sheet>
      </OverlayProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(capture).not.toHaveBeenCalled()
  })

  it('真的往下拖（超過幾 px）才 capture', () => {
    const capture = vi.fn()
    proto.setPointerCapture = capture
    render(
      <OverlayProvider>
        <Sheet open label="表單" onClose={() => {}}>
          <div data-sheet-drag data-testid="drag">
            標頭
          </div>
        </Sheet>
      </OverlayProvider>,
    )
    const drag = screen.getByTestId('drag')
    fireEvent.pointerDown(drag, { clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(drag, { clientY: 130, pointerId: 1 })
    expect(capture).toHaveBeenCalled()
    fireEvent.pointerUp(drag, { clientY: 130, pointerId: 1 })
  })
})

describe('SwipeRow：關著的動作按鈕', () => {
  it('不在 Tab 順序裡（React 18 不支援 inert prop，所以用 tabindex）；打開的那一側才可以 Tab 到', () => {
    render(
      <ul>
        <SwipeRow end={{ label: '刪除', tone: 'danger', onTrigger: () => {} }}>
          <ListItem title="紀錄" onClick={() => {}} />
        </SwipeRow>
      </ul>,
    )
    const del = screen.getByRole('button', { name: '刪除', hidden: true })
    expect(del).toHaveAttribute('tabindex', '-1')
    expect(del.closest('.ui-swipe-actions')).toHaveAttribute('inert')

    const row = screen.getByRole('button', { name: '紀錄' })
    fireEvent.pointerDown(row, { clientX: 200, clientY: 100, pointerId: 1, isPrimary: true })
    fireEvent.pointerMove(row, { clientX: 160, clientY: 100, pointerId: 1, isPrimary: true })
    fireEvent.pointerMove(row, { clientX: 130, clientY: 100, pointerId: 1, isPrimary: true })
    fireEvent.pointerUp(row, { clientX: 130, clientY: 100, pointerId: 1, isPrimary: true })
    expect(del).not.toHaveAttribute('tabindex', '-1')
    expect(del.closest('.ui-swipe-actions')).not.toHaveAttribute('inert')
  })
})
