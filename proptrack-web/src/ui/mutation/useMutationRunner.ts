import { onScopeDispose, ref } from 'vue'
import { useToasts } from '../toast/toasts'

export interface MutationRun<Result> {
  execute: () => Promise<Result>
  /** Runs after a successful write whose response is still wanted. */
  onSuccess?: (result: Result) => void | Promise<void>
  /** The toast shown after a successful write, if any. */
  success?: string
  /** The toast shown after a failed write: fixed text, or text for the error. */
  failure: string | ((error: unknown) => string)
}

/**
 * Runs foreground writes, one at a time. While a write is pending, further
 * runs are ignored, so a double click sends one request. A failed write shows
 * an operation toast and leaves the caller's state as it was.
 *
 * `reset()` drops the pending write: its response, when it arrives, is
 * ignored. Call it when the form is reset or switches to another record. The
 * runner resets itself when its component unmounts.
 */
export function useMutationRunner() {
  const toasts = useToasts()
  const isPending = ref(false)
  let current = 0

  async function run<Result>({ execute, onSuccess, success, failure }: MutationRun<Result>): Promise<void> {
    if (isPending.value) return
    isPending.value = true
    const mine = ++current
    const isCurrent = () => mine === current

    try {
      const result = await execute()
      if (!isCurrent()) return
      await onSuccess?.(result)
      if (!isCurrent()) return
      if (success) toasts.show('success', success)
    } catch (error) {
      if (!isCurrent()) return
      toasts.show('error', typeof failure === 'function' ? failure(error) : failure)
    } finally {
      if (isCurrent()) isPending.value = false
    }
  }

  function reset() {
    current += 1
    isPending.value = false
  }

  onScopeDispose(reset)

  return { run, isPending, reset }
}
