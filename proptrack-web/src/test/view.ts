import type { mountAt } from './mountAt'

/** A view mounted by `mountAt`. */
export type View = Awaited<ReturnType<typeof mountAt>>

/** The value a record page shows for the field labelled `label`. */
export function field(view: View, label: string): string {
  const term = view.findAll('dt').find((dt) => dt.text() === label)
  if (!term) throw new Error(`No field labelled "${label}"`)
  return (term.element.nextElementSibling as HTMLElement).textContent!.trim()
}

/** The page's section headed `title`. */
export function section(view: View, title: string) {
  const found = view.findAll('section').find((s) => s.find('h2').exists() && s.find('h2').text() === title)
  if (!found) throw new Error(`No section headed "${title}"`)
  return found
}

/** The page's button labelled `label`, if it shows one. */
export function button(view: View, label: string) {
  return view.findAll('button').find((b) => b.text() === label)
}

/** The open confirmation dialog, which renders over the page at the end of the document. */
export function confirmDialog(): HTMLElement | null {
  return document.querySelector('[role="alertdialog"]')
}

/** The open confirmation dialog's button labelled `label`. */
export function dialogButton(label: string): HTMLButtonElement {
  const found = [...(confirmDialog()?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === label)
  if (!found) throw new Error(`No dialog button labelled "${label}"`)
  return found
}

/** The text of each toast on screen. */
export function toasts(view: View): string[] {
  return view.findAll('.toast .toast__title').map((title) => title.text())
}

/** A promise to resolve later, for holding a response back. */
export function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => { resolve = done })
  return { promise, resolve }
}
