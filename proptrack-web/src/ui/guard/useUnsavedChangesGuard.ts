import { onMounted, onUnmounted, ref, type Ref } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'

/**
 * Asks before a changed draft is left: on leaving the route, on switching
 * to another record in the same view, and, through the browser's own
 * warning, on closing or reloading the tab. It asks only while `isChanged`.
 * Render `UnsavedChangesDialog` with the result to ask in the app's dialog.
 */
export function useUnsavedChangesGuard(isChanged: Ref<boolean>) {
  const isAsking = ref(false)
  let answer: ((leave: boolean) => void) | undefined

  function settle(leave: boolean) {
    isAsking.value = false
    answer?.(leave)
    answer = undefined
  }

  /** Resolves whether to go ahead with leaving. */
  function ask(): Promise<boolean> | true {
    if (!isChanged.value) return true
    // A newer navigation replaces one still waiting for an answer.
    settle(false)
    isAsking.value = true
    return new Promise((resolve) => { answer = resolve })
  }

  onBeforeRouteLeave(ask)
  onBeforeRouteUpdate(ask)

  function onBeforeUnload(event: BeforeUnloadEvent) {
    if (!isChanged.value) return
    event.preventDefault()
    // Older browsers show their warning only when this is set.
    event.returnValue = ''
  }
  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onUnmounted(() => {
    window.removeEventListener('beforeunload', onBeforeUnload)
    settle(false)
  })

  return {
    isAsking,
    /** Leaves, dropping the changes. */
    leave: () => settle(true),
    /** Stays, keeping the draft. */
    stay: () => settle(false),
  }
}

export type UnsavedChangesGuard = ReturnType<typeof useUnsavedChangesGuard>
