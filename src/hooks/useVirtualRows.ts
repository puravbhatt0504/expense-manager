import { useEffect, useRef, useState } from 'react'
import { getVisibleRange } from '../lib/table.ts'

/**
 * Virtual scrolling: tells the table which rows are on screen so it only renders those.
 * Relies on every row having the same height.
 */
export function useVirtualRows(rowCount: number, rowHeight: number) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(600)

  useEffect(() => {
    const element = scrollRef.current!
    const observer = new ResizeObserver(() => setViewportHeight(element.clientHeight))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Rounded to whole rows, so React only re-renders when a new row comes into view.
  function onScroll() {
    setScrollTop(Math.floor(scrollRef.current!.scrollTop / rowHeight) * rowHeight)
  }

  function scrollToTop() {
    scrollRef.current!.scrollTop = 0
  }

  const range = getVisibleRange(scrollTop, viewportHeight, rowHeight, rowCount)
  return { ...range, scrollRef, onScroll, scrollToTop }
}
