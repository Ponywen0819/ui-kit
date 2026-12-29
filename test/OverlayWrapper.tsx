import type { ReactNode } from 'react'
import { OverlayProvider } from '../src/index.js'

export function OverlayWrapper({ children }: { children: ReactNode }) {
  return (
    <OverlayProvider>
      <div id="app">{children}</div>
    </OverlayProvider>
  )
}
