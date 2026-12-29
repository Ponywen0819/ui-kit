import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BackButton, HeaderButton, Page, PageHeader } from '../index.js'

function renderRefreshablePage(onRefresh: () => Promise<void>) {
  render(
    <Page onRefresh={onRefresh}>
      <p>內容</p>
    </Page>,
  )
  return screen.getByText('內容').closest('.ui-app-content') as HTMLElement
}

function pullDown(content: Element, dy: number) {
  fireEvent.touchStart(content, { touches: [{ clientX: 0, clientY: 100 }] })
  fireEvent.touchMove(content, { touches: [{ clientX: 0, clientY: 100 + dy / 2 }] })
  fireEvent.touchMove(content, { touches: [{ clientX: 0, clientY: 100 + dy }] })
  fireEvent.touchEnd(content, { changedTouches: [{ clientX: 0, clientY: 100 + dy }] })
}

describe('PageHeader、Page', () => {
  it('h1 標題、左右按鈕、第二列', async () => {
    const back = vi.fn()
    render(
      <Page
        header={
          <PageHeader
            title="紀錄"
            start={<BackButton onClick={back} />}
            end={<HeaderButton onClick={() => {}}>加入行事曆</HeaderButton>}
          >
            <div>segment</div>
          </PageHeader>
        }
      >
        <p>內容</p>
      </Page>,
    )
    expect(screen.getByRole('heading', { level: 1, name: '紀錄' })).toBeInTheDocument()
    const backBtn = screen.getByRole('button', { name: '返回' })
    expect(backBtn).toHaveClass('ui-header-btn')
    await userEvent.click(backBtn)
    expect(back).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '加入行事曆' })).toHaveClass('ui-header-btn')
    expect(screen.getByText('segment').closest('.ui-page-header-row2')).not.toBeNull()
    expect(screen.getByText('內容').closest('.ui-app-content')).not.toBeNull()
    expect(screen.getByText('內容').closest('.ui-app-page')).not.toBeNull()
  })

  it('BackButton 的文字可以換', () => {
    render(<BackButton label="首頁" onClick={() => {}} />)
    expect(screen.getByRole('button', { name: '首頁' })).toBeInTheDocument()
  })
})

describe('Page 的下拉更新', () => {
  it('onRefresh：在頂端往下拉超過 70px 觸發，完成前顯示轉圈', async () => {
    let finish: () => void = () => {}
    const onRefresh = vi.fn(() => new Promise<void>((r) => (finish = r)))
    const content = renderRefreshablePage(onRefresh)
    pullDown(content, 40)
    expect(onRefresh).not.toHaveBeenCalled()
    pullDown(content, 160)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status', { name: '更新中' })).toBeInTheDocument()
    await act(async () => finish())
    await waitFor(() => expect(screen.queryByRole('status', { name: '更新中' })).not.toBeInTheDocument())
  })

  it('不在頂端（scrollTop > 0）時往下拉不會觸發', () => {
    const onRefresh = vi.fn(() => Promise.resolve())
    const content = renderRefreshablePage(onRefresh)
    content.scrollTop = 50
    pullDown(content, 200)
    expect(onRefresh).not.toHaveBeenCalled()
  })

  it('有 onRefresh 時內容區加上 ui-app-content-refresh（關掉原生回彈）', () => {
    const { container, rerender } = render(<Page onRefresh={() => Promise.resolve()}>內容</Page>)
    expect(container.querySelector('.ui-app-content')).toHaveClass('ui-app-content-refresh')
    rerender(<Page>內容</Page>)
    expect(container.querySelector('.ui-app-content')).not.toHaveClass('ui-app-content-refresh')
  })
})
