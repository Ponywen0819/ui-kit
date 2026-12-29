import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { drag, failPointerCapture } from '../../test/pointer.js'
import { ListItem, SwipeRow } from '../index.js'

function swipe(row: Element, dx: number, dy = 0) {
  drag(row, [
    { clientX: 200, clientY: 100 },
    { clientX: 200 + dx / 2, clientY: 100 + dy / 2 },
    { clientX: 200 + dx, clientY: 100 + dy },
  ])
}

function DeletableRow({ name }: { name: string }) {
  return (
    <SwipeRow end={{ label: `刪除${name}`, tone: 'danger', onTrigger: () => {} }}>
      <ListItem title={name} onClick={() => {}} />
    </SwipeRow>
  )
}

const rowNamed = (name: string) => screen.getByRole('button', { name })
const swipeRowNamed = (name: string) => rowNamed(name).closest('.ui-swipe')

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
    const swipeRow = row.closest('.ui-swipe') as HTMLElement
    return { dup, del, rowClick, row, swipeRow, swipeBy: (dx: number, dy = 0) => swipe(row, dx, dy) }
  }

  it('關著時動作按鈕不在 Tab 順序、也不給輔助科技', () => {
    const { swipeRow } = setup()
    for (const btn of swipeRow.querySelectorAll('.ui-swipe-action')) {
      expect(btn.closest('[aria-hidden="true"], [inert]')).not.toBeNull()
    }
  })

  it('往左拖一點：停在打開，露出「刪除」；按了觸發並關回去', async () => {
    const { del, swipeRow, swipeBy } = setup()
    swipeBy(-70)
    expect(swipeRow).toHaveAttribute('data-open', 'end')
    const btn = screen.getByRole('button', { name: '刪除' })
    await userEvent.click(btn)
    expect(del).toHaveBeenCalledTimes(1)
    expect(swipeRow).not.toHaveAttribute('data-open')
  })

  it('往右拖：露出開頭的動作', () => {
    const { swipeRow, swipeBy } = setup()
    swipeBy(70)
    expect(swipeRow).toHaveAttribute('data-open', 'start')
    expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument()
  })

  it('拖太短（< 40px）彈回去，不打開', () => {
    const { swipeRow, swipeBy } = setup()
    swipeBy(-20)
    expect(swipeRow).not.toHaveAttribute('data-open')
  })

  it('fullSwipe：一路拖過 180px 直接觸發', () => {
    const { dup, del, swipeBy } = setup({ fullSwipe: true })
    swipeBy(-220)
    expect(del).toHaveBeenCalledTimes(1)
    swipeBy(220)
    expect(dup).toHaveBeenCalledTimes(1)
  })

  it('沒開 fullSwipe 時拖很遠也只是打開', () => {
    const { del, swipeRow, swipeBy } = setup()
    swipeBy(-220)
    expect(del).not.toHaveBeenCalled()
    expect(swipeRow).toHaveAttribute('data-open', 'end')
  })

  it('拖完不會順便觸發列的 click；打開時點列本身只會關起來', async () => {
    const { rowClick, row, swipeRow, swipeBy } = setup()
    swipeBy(-70)
    fireEvent.click(row)
    expect(rowClick).not.toHaveBeenCalled()
    await userEvent.click(row)
    expect(swipeRow).not.toHaveAttribute('data-open')
    expect(rowClick).not.toHaveBeenCalled()
    await userEvent.click(row)
    expect(rowClick).toHaveBeenCalledTimes(1)
  })

  it('垂直移動（捲動）不會打開', () => {
    const { swipeRow, swipeBy } = setup()
    swipeBy(-30, 80)
    expect(swipeRow).not.toHaveAttribute('data-open')
  })

  describe('關著的動作按鈕', () => {
    it('不在 Tab 順序裡（React 18 不支援 inert prop，所以用 tabindex）；打開的那一側才可以 Tab 到', () => {
      render(
        <ul>
          <DeletableRow name="A" />
        </ul>,
      )
      const del = screen.getByRole('button', { name: '刪除A', hidden: true })
      expect(del).toHaveAttribute('tabindex', '-1')
      expect(del.closest('.ui-swipe-actions')).toHaveAttribute('inert')
      swipe(rowNamed('A'), -70)
      expect(del).not.toHaveAttribute('tabindex', '-1')
      expect(del.closest('.ui-swipe-actions')).not.toHaveAttribute('inert')
    })
  })

  describe('setPointerCapture 失敗時', () => {
    it('SwipeRow 照樣滑開', () => {
      const uncaughtErrors = failPointerCapture()
      render(
        <ul>
          <DeletableRow name="A" />
        </ul>,
      )
      swipe(rowNamed('A'), -70)
      expect(swipeRowNamed('A')).toHaveAttribute('data-open', 'end')
      expect(uncaughtErrors).toEqual([])
    })
  })
})

describe('多列 SwipeRow：一次只開一列', () => {
  function TwoRows() {
    const [showA, setShowA] = useState(true)
    return (
      <>
        <ul>
          {showA && <DeletableRow name="A" />}
          <DeletableRow name="B" />
        </ul>
        <button type="button" onClick={() => setShowA(false)}>
          hide
        </button>
      </>
    )
  }

  it('打開 B 時 A 自動收起', () => {
    render(<TwoRows />)
    swipe(rowNamed('A'), -70)
    expect(swipeRowNamed('A')).toHaveAttribute('data-open', 'end')
    swipe(rowNamed('B'), -70)
    expect(swipeRowNamed('B')).toHaveAttribute('data-open', 'end')
    expect(swipeRowNamed('A')).not.toHaveAttribute('data-open')
  })

  it('A 開著時在 B 上按下就收起 A', () => {
    render(<TwoRows />)
    swipe(rowNamed('A'), -70)
    expect(swipeRowNamed('A')).toHaveAttribute('data-open', 'end')
    drag(rowNamed('B'), [{ clientX: 50, clientY: 100 }])
    expect(swipeRowNamed('A')).not.toHaveAttribute('data-open')
  })

  it('開著的列卸載後，其他列照常運作', () => {
    render(<TwoRows />)
    swipe(rowNamed('A'), -70)
    fireEvent.click(screen.getByRole('button', { name: 'hide' }))
    swipe(rowNamed('B'), -70)
    expect(swipeRowNamed('B')).toHaveAttribute('data-open', 'end')
  })
})
