import { createContext, useContext } from 'react'

/** 「跳到主要內容」的目標 id 的預設值。 */
export const CONTENT_ID = 'content'

/** AppShell 的版面：single＝單欄卡片；reader＝兩欄（頁面自己用 ReaderShell）。 */
export type AppLayout = 'single' | 'reader'

export const ContentIdContext = createContext(CONTENT_ID)

/** 目前 AppShell 的主要內容 id（沒有 AppShell 時是 CONTENT_ID）。 */
export const useContentId = () => useContext(ContentIdContext)
