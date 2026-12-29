import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ListItem, OverlayProvider, Page, Sheet, SwipeRow, type SheetDetent } from '../src/index.js'
import '../src/styles/index.css'

const FILLER_ROWS = Array.from({ length: 30 }, (_, i) => `項目 ${i}`)
const FILLER_LINES = Array.from({ length: 40 }, (_, i) => `第 ${i} 行`)

function record(event: string): void {
  document.body.dataset.events = [document.body.dataset.events, event].filter(Boolean).join(' ')
}

function DemoSheet({ open, canClose, onClose }: { open: boolean; canClose: boolean; onClose: () => void }) {
  const [detent, setDetent] = useState<SheetDetent>('large')
  return (
    <Sheet
      open={open}
      label="面板"
      detent={detent}
      onDetentChange={setDetent}
      canClose={() => {
        record('ask')
        return canClose
      }}
      onClose={onClose}
    >
      <div data-testid="sheet-scroller" style={{ height: '100%', overflow: 'auto' }}>
        {FILLER_LINES.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </Sheet>
  )
}

function Demo() {
  const [open, setOpen] = useState(false)
  const [canClose, setCanClose] = useState(true)
  const openSheet = (closable: boolean) => {
    setCanClose(closable)
    setOpen(true)
  }

  return (
    <>
      <Page onRefresh={async () => record('refresh')}>
        <button type="button" onClick={() => openSheet(true)}>
          開啟面板
        </button>
        <button type="button" onClick={() => openSheet(false)}>
          開啟不可關的面板
        </button>
        <ul className="ui-list">
          <SwipeRow
            start={{ label: '複製', onTrigger: () => record('copy'), fullSwipe: true }}
            end={{ label: '刪除', onTrigger: () => record('delete'), fullSwipe: true }}
          >
            <ListItem title="甲" onClick={() => record('click')} />
          </SwipeRow>
          <SwipeRow end={{ label: '封存', onTrigger: () => record('archive') }}>
            <ListItem title="乙" onClick={() => record('click')} />
          </SwipeRow>
          {FILLER_ROWS.map((title) => (
            <SwipeRow key={title} end={{ label: `刪除${title}`, onTrigger: () => record('delete') }}>
              <ListItem title={title} onClick={() => record('click')} />
            </SwipeRow>
          ))}
        </ul>
      </Page>
      <DemoSheet open={open} canClose={canClose} onClose={() => setOpen(false)} />
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <OverlayProvider>
    <Demo />
  </OverlayProvider>,
)
