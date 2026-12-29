import { createContext, useContext } from 'react'

export const CONTENT_ID = 'content'

export type AppLayout = 'single' | 'reader'

export const ContentIdContext = createContext(CONTENT_ID)

export const useContentId = () => useContext(ContentIdContext)
