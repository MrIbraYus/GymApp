import { createContext, type RefObject } from 'react'
/** The element that scrolls the current screen (lets screens react to scroll position). */
export const ScrollCtx = createContext<RefObject<HTMLDivElement | null> | null>(null)
