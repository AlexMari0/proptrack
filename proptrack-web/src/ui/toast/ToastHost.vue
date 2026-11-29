<script setup lang="ts">
import { useToasts } from './toasts'

/** Shows operation toasts over the page. Mount it once, beside the app's router view. */
const toasts = useToasts()
</script>

<template>
  <div class="toast-host" aria-label="Notifications">
    <div
      v-for="toast in toasts.toasts"
      :key="toast.id"
      :class="['toast', `toast--${toast.tone}`]"
      :role="toast.tone === 'error' ? 'alert' : 'status'"
    >
      <svg v-if="toast.tone === 'success'" class="toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
      <svg v-else class="toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
      <p class="toast__title">{{ toast.title }}</p>
      <button type="button" class="toast__close" aria-label="Dismiss" @click="toasts.dismiss(toast.id)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: 20px;
  bottom: 20px;
  left: 20px;
  z-index: var(--z-toast);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
  pointer-events: none;
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: min(380px, 100%);
  padding: 12px 14px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid var(--g100);
  box-shadow: 0 8px 24px rgba(26, 23, 18, 0.08);
}
.toast--success { border-color: rgba(34,197,94,0.25); }
.toast--success .toast__icon { color: #15803d; }
.toast--error { border-color: rgba(239,68,68,0.25); }
.toast--error .toast__icon { color: #dc2626; }
.toast__icon { width: 18px; height: 18px; flex-shrink: 0; margin-top: 1px; }
.toast__title { flex: 1; margin: 0; font-size: 0.84rem; font-weight: 500; color: var(--g800); line-height: 1.45; }
.toast__close {
  display: flex;
  border: none;
  background: transparent;
  padding: 2px;
  color: var(--g400);
  cursor: pointer;
  border-radius: 4px;
}
.toast__close:hover { color: var(--g900); }
.toast__close:focus-visible { outline: 2px solid var(--amber); outline-offset: 1px; }
.toast__close svg { width: 14px; height: 14px; }
</style>
