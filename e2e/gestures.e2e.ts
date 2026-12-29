import { expect, test, type Locator, type Page } from '@playwright/test'

const DRAG_STEPS = 12
const FRAME_MS = 16

interface DragOptions {
  cancel?: boolean
  beforeRelease?: () => Promise<void>
}

/** 送出真正的觸控事件，由瀏覽器自己決定是捲動還是交給元件；`mouse` 模擬不出這件事。 */
async function touchDrag(target: Locator, dx: number, dy: number, { cancel, beforeRelease }: DragOptions = {}) {
  const page = target.page()
  const box = (await target.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let step = 1; step <= DRAG_STEPS; step++) {
    const progress = step / DRAG_STEPS
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + dx * progress, y: y + dy * progress }],
    })
    await page.waitForTimeout(FRAME_MS)
  }
  await beforeRelease?.()
  await session.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] })
  await session.detach()
}

const row = (page: Page, title: string) => page.locator('.ui-swipe').filter({ has: page.getByText(title, { exact: true }) })
const content = (page: Page, title: string) => row(page, title).locator('.ui-swipe-content')
const handle = (page: Page) => page.locator('.ui-sheet-handle')
const sheet = (page: Page) => page.locator('.ui-sheet')

const offsetX = (target: Locator) => target.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e)
const top = (target: Locator) => target.evaluate((el) => el.getBoundingClientRect().top)
const expectOffset = (page: Page, title: string, x: number) => expect.poll(() => offsetX(content(page, title))).toBe(x)
const expectEvents = (page: Page, events: string) =>
  expect.poll(() => page.evaluate(() => document.body.dataset.events ?? '')).toBe(events)

async function openSheet(page: Page, buttonName = '開啟面板'): Promise<number> {
  await page.getByRole('button', { name: buttonName, exact: true }).tap()
  await sheet(page).evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
  return top(sheet(page))
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(content(page, '甲')).toBeVisible()
})

test.describe('SwipeRow', () => {
  for (const [direction, dx, restingX] of [
    ['左', -60, -88],
    ['右', 60, 88],
  ] as const) {
    test(`往${direction}滑過門檻就停在打開`, async ({ page }) => {
      await touchDrag(content(page, '甲'), dx, 0)
      await expectOffset(page, '甲', restingX)
      await expectEvents(page, '')
    })
  }

  test('滑不到門檻就彈回，之後點擊照常', async ({ page }) => {
    await touchDrag(content(page, '甲'), -25, 0)
    await expectOffset(page, '甲', 0)
    await expectEvents(page, '')
    await content(page, '甲').tap()
    await expectEvents(page, 'click')
  })

  test('fullSwipe 一路滑到底直接觸發並收合', async ({ page }) => {
    await touchDrag(content(page, '甲'), -230, 0)
    await expectEvents(page, 'delete')
    await expectOffset(page, '甲', 0)
  })

  test('沒有 fullSwipe 時滑到底只打開', async ({ page }) => {
    await touchDrag(content(page, '乙'), -230, 0)
    await expectOffset(page, '乙', -88)
    await expectEvents(page, '')
  })

  test('沒有動作的方向滑不動', async ({ page }) => {
    await touchDrag(content(page, '乙'), 90, 0, {
      beforeRelease: async () => expect(await offsetX(content(page, '乙'))).toBe(0),
    })
    await expectOffset(page, '乙', 0)
  })

  test('打開後點動作會觸發並收合', async ({ page }) => {
    await touchDrag(content(page, '甲'), -60, 0)
    await expectOffset(page, '甲', -88)
    await page.getByRole('button', { name: '刪除', exact: true }).tap()
    await expectEvents(page, 'delete')
    await expectOffset(page, '甲', 0)
  })

  test('打開後點內容只收合，不觸發點擊', async ({ page }) => {
    await touchDrag(content(page, '甲'), -60, 0)
    await expectOffset(page, '甲', -88)
    await content(page, '甲').tap({ position: { x: 150, y: 10 } })
    await expectOffset(page, '甲', 0)
    await expectEvents(page, '')
  })

  test('打開後可以反向滑關', async ({ page }) => {
    await touchDrag(content(page, '甲'), -60, 0)
    await expectOffset(page, '甲', -88)
    await touchDrag(content(page, '甲'), 70, 0)
    await expectOffset(page, '甲', 0)
  })

  test('滑開另一列時，前一列收合', async ({ page }) => {
    await touchDrag(content(page, '甲'), -60, 0)
    await expectOffset(page, '甲', -88)
    await touchDrag(content(page, '乙'), -60, 0)
    await expectOffset(page, '甲', 0)
    await expectOffset(page, '乙', -88)
  })

  test('手勢被系統取消就還原', async ({ page }) => {
    await touchDrag(content(page, '甲'), -60, 0, { cancel: true })
    await expectOffset(page, '甲', 0)
    await expectEvents(page, '')
  })

  for (const [name, dx, dy] of [
    ['垂直滑', 8, -250],
    ['斜滑偏垂直', -70, -200],
  ] as const) {
    test(`${name}是捲動頁面，不會滑開`, async ({ page }) => {
      const before = await top(row(page, '項目 6'))
      await touchDrag(content(page, '項目 6'), dx, dy)
      await expect.poll(() => top(row(page, '項目 6'))).toBeLessThan(before - 100)
      await expectOffset(page, '項目 6', 0)
      await expectEvents(page, '')
    })
  }
})

test('Page：在頂端下拉會更新', async ({ page }) => {
  await touchDrag(content(page, '甲'), 0, 200)
  await expectEvents(page, 'refresh')
})

test.describe('Sheet', () => {
  test('下拖一點會跟著手指，放開就彈回', async ({ page }) => {
    const restingTop = await openSheet(page)
    await touchDrag(handle(page), 0, 60, {
      beforeRelease: async () => expect(await top(sheet(page))).toBeCloseTo(restingTop + 60, 0),
    })
    await expect.poll(() => top(sheet(page))).toBe(restingTop)
    await expectEvents(page, '')
  })

  test('下拖過門檻就關閉，重開位置正常', async ({ page }) => {
    const restingTop = await openSheet(page)
    await touchDrag(handle(page), 0, 200)
    await expect(sheet(page)).toHaveCount(0)
    await expectEvents(page, 'ask')
    expect(await openSheet(page)).toBe(restingTop)
  })

  test('上拖展開，下拖收回', async ({ page }) => {
    const restingTop = await openSheet(page)
    await touchDrag(handle(page), 0, -80)
    await expect(sheet(page)).toHaveClass(/ui-sheet-full/)
    await expect.poll(() => top(sheet(page))).toBe(8)
    await touchDrag(handle(page), 0, 100)
    await expect(sheet(page)).toHaveClass(/ui-sheet-large/)
    await expect.poll(() => top(sheet(page))).toBe(restingTop)
  })

  test('點把手切換高度', async ({ page }) => {
    await openSheet(page)
    await handle(page).tap()
    await expect(sheet(page)).toHaveClass(/ui-sheet-full/)
  })

  test('canClose 不准時彈回', async ({ page }) => {
    const restingTop = await openSheet(page, '開啟不可關的面板')
    await touchDrag(handle(page), 0, 200)
    await expectEvents(page, 'ask')
    await expect.poll(() => top(sheet(page))).toBe(restingTop)
  })

  test('在內容上滑動是捲動內容，不會拖動面板', async ({ page }) => {
    const restingTop = await openSheet(page)
    await touchDrag(page.getByText('第 8 行'), 0, -200)
    await expect.poll(() => page.getByTestId('sheet-scroller').evaluate((el) => el.scrollTop)).toBeGreaterThan(100)
    expect(await top(sheet(page))).toBe(restingTop)
  })

  test('點背景關閉', async ({ page }) => {
    await openSheet(page)
    await page.touchscreen.tap(200, 20)
    await expect(sheet(page)).toHaveCount(0)
  })
})
