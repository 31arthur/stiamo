import { useCallback, useEffect, useState } from 'react'

/** Keys that are about to be typed into something, not pressed at the list. */
function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el || !el.tagName) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || !!el.closest('[role="dialog"], [role="menu"], [role="listbox"]')
}

export interface ListKeys<T> {
  /** The row that is in focus (or -1 when the list is empty). */
  active: number
  setActive: (i: number) => void
  /** Props for a row: its place, and whether it is the one in focus. */
  rowProps: (i: number) => { 'data-row': number; 'data-active': boolean; onMouseDown: () => void }
  item: T | undefined
}

/**
 * Keyboard for a list, the same everywhere: j and k (or the arrows) move, and any other key in `keys` acts on the row in focus
 * (d done, t tomorrow, x drop). Ignored while typing, in a dialog or with a modifier held, so it never fights the page.
 */
export function useListKeys<T>(items: T[], keys: Record<string, (item: T) => void>): ListKeys<T> {
  const [raw, setActive] = useState(0)
  const active = items.length === 0 ? -1 : Math.min(raw, items.length - 1)

  const move = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(items.length - 1, to))
      setActive(next)
      document.querySelector(`[data-row="${next}"]`)?.scrollIntoView({ block: 'nearest' })
    },
    [items.length],
  )

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || items.length === 0) return
      const k = e.key.toLowerCase()
      if (k === 'j' || e.key === 'ArrowDown') {
        e.preventDefault()
        move(active + 1)
      } else if (k === 'k' || e.key === 'ArrowUp') {
        e.preventDefault()
        move(active - 1)
      } else if (keys[k] && items[active]) {
        e.preventDefault()
        keys[k](items[active])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [items, keys, active, move])

  return {
    active,
    setActive,
    rowProps: (i) => ({ 'data-row': i, 'data-active': i === active, onMouseDown: () => setActive(i) }),
    item: items[active],
  }
}
