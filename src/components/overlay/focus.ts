const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function getFocusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter((el) => !el.closest('[hidden]'))
}

export function focusInitial(dialog: HTMLElement): void {
  const preferred = dialog.querySelector<HTMLElement>('[data-autofocus]')
  const target = preferred ?? getFocusable(dialog)[0] ?? dialog
  target.focus()
}

export function keepTabInside(e: KeyboardEvent, dialog: HTMLElement): void {
  const focusable = getFocusable(dialog)
  const first = focusable[0] ?? dialog
  const last = focusable.at(-1) ?? dialog
  const [edge, wrapTo] = e.shiftKey ? [first, last] : [last, first]
  const active = document.activeElement
  const staysInside = focusable.length > 0 && active !== edge && dialog.contains(active)
  if (staysInside) return
  e.preventDefault()
  wrapTo.focus()
}
