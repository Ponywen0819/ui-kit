import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListHeader, ListItem } from '../index.js'

describe('ListItem', () => {
  it('有 onClick：主要區域是按鈕（含 start、標題、副標、end）；trailing 在按鈕外面', async () => {
    const onClick = vi.fn()
    const onTrailing = vi.fn()
    render(
      <ul className="ui-list">
        <ListItem
          start={<span>⛽</span>}
          title="加油"
          subtitle="03/02 · 40 L"
          end={<span>$1,200</span>}
          trailing={
            <button type="button" onClick={onTrailing}>
              刪除
            </button>
          }
          onClick={onClick}
          detail
        />
      </ul>,
    )
    const main = screen.getByRole('button', { name: /加油/ })
    expect(main).toHaveClass('ui-item-main')
    expect(main).toHaveTextContent('03/02 · 40 L')
    expect(main).toHaveTextContent('$1,200')
    expect(main.closest('li')).toHaveClass('ui-item')
    expect(main.querySelector('.ui-item-detail')).not.toBeNull()
    const trailing = screen.getByRole('button', { name: '刪除' })
    expect(main).not.toContainElement(trailing)
    await userEvent.click(main)
    expect(onClick).toHaveBeenCalledTimes(1)
    await userEvent.click(trailing)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onTrailing).toHaveBeenCalledTimes(1)
  })

  it('沒有 onClick：不是按鈕', () => {
    render(
      <ul>
        <ListItem title="版本" end="v1.0" />
      </ul>,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('版本').closest('.ui-item-main')).not.toBeNull()
  })

  it('mainProps 會接到主要區域上（例如長按的 pointer handlers）', () => {
    const onPointerDown = vi.fn()
    render(
      <ul>
        <ListItem title="x" onClick={() => {}} mainProps={{ onPointerDown, className: 'no-callout' }} />
      </ul>,
    )
    const main = screen.getByRole('button', { name: 'x' })
    expect(main).toHaveClass('ui-item-main', 'no-callout')
    fireEvent.pointerDown(main)
    expect(onPointerDown).toHaveBeenCalled()
  })
})

describe('ListHeader', () => {
  it('ListHeader 是 sticky 的分組標題', () => {
    render(<ListHeader>2026 年 3 月</ListHeader>)
    expect(screen.getByText('2026 年 3 月').closest('.ui-list-header')).not.toBeNull()
  })
})
