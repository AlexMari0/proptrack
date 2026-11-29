import { defineStore } from 'pinia'

export interface Toast {
  id: number
  tone: 'success' | 'error'
  title: string
}

/** How long a toast stays up, by tone: errors stay long enough to read twice. */
const DURATION_MS = { success: 5000, error: 8000 }

let nextId = 0

/** The operation toasts `ToastHost` shows. */
export const useToasts = defineStore('toasts', {
  state: () => ({ toasts: [] as Toast[] }),
  actions: {
    show(tone: Toast['tone'], title: string) {
      const id = ++nextId
      this.toasts.push({ id, tone, title })
      setTimeout(() => this.dismiss(id), DURATION_MS[tone])
    },
    dismiss(id: number) {
      this.toasts = this.toasts.filter((toast) => toast.id !== id)
    },
  },
})
