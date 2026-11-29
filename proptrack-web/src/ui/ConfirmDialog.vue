<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'

/**
 * Asks the user to confirm an action, over the page. `intent` sets the
 * confirm button's look: destructive for deletes, caution for actions that
 * are hard to undo, constructive otherwise. Focus starts on Cancel, Escape
 * cancels, and focus returns to where it was when the dialog closes.
 */
const props = withDefaults(
  defineProps<{
    open: boolean
    intent: 'constructive' | 'caution' | 'destructive'
    title: string
    message?: string
    confirmLabel: string
    cancelLabel?: string
    /** Disables confirm while the action runs. */
    isPending?: boolean
  }>(),
  { cancelLabel: 'Cancel', message: undefined, isPending: false },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const id = useId()
const panel = ref<HTMLElement>()
const cancelButton = ref<HTMLButtonElement>()
let returnFocusTo: HTMLElement | null = null

watch(
  () => props.open,
  async (open) => {
    if (open) {
      returnFocusTo = document.activeElement as HTMLElement | null
      await nextTick()
      cancelButton.value?.focus()
    } else {
      returnFocusTo?.focus?.()
      returnFocusTo = null
    }
  },
)

const CONFIRM_CLASS = { constructive: 'btn-primary', caution: 'btn-primary confirm-dialog__confirm--caution', destructive: 'btn-danger' }

/** Keeps Tab within the dialog, and cancels on Escape. */
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('cancel')
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = [...panel.value.querySelectorAll<HTMLElement>('button:not([disabled])')]
  const first = focusable[0]
  const last = focusable.at(-1)
  if (!first || !last) return
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="confirm-dialog__backdrop" @click.self="emit('cancel')">
      <div
        ref="panel"
        class="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        :aria-labelledby="`${id}-title`"
        :aria-describedby="message ? `${id}-message` : undefined"
        @keydown="onKeydown"
      >
        <h2 :id="`${id}-title`" class="confirm-dialog__title">{{ title }}</h2>
        <p v-if="message" :id="`${id}-message`" class="confirm-dialog__message">{{ message }}</p>
        <div class="confirm-dialog__actions">
          <button ref="cancelButton" type="button" class="btn-ghost" @click="emit('cancel')">{{ cancelLabel }}</button>
          <button type="button" :class="CONFIRM_CLASS[intent]" :disabled="isPending" @click="emit('confirm')">{{ confirmLabel }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-dialog__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(26, 23, 18, 0.35);
}
.confirm-dialog {
  width: min(420px, 100%);
  padding: 22px 24px 20px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 24px 60px rgba(26, 23, 18, 0.18);
}
.confirm-dialog__title { margin: 0; font-size: 1rem; font-weight: 700; color: var(--g900); }
.confirm-dialog__message { margin: 8px 0 0; font-size: 0.86rem; line-height: 1.5; color: var(--g500); }
.confirm-dialog__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 20px; }
.confirm-dialog__confirm--caution { background: var(--amber); }
</style>
