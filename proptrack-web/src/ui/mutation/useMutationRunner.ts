import { onScopeDispose, ref } from 'vue'
import { isAxiosError } from 'axios'
import { useToasts } from '../toast/toasts'

/** The toast shown when the API refuses a form's values (422). */
export const CHECK_THE_FORM = 'Check the form: some fields need changing.'

export interface MutationRun<Result> {
  execute: () => Promise<Result>
  /** Runs after a successful write whose response is still wanted. */
  onSuccess?: (result: Result) => void | Promise<void>
  /** The toast shown after a successful write, if any. */
  success?: string
  /** The toast shown after a failed write: fixed text, or text for the error. */
  failure: string | ((error: unknown) => string)
  /**
   * For a write from a form: receives the first message for each field the
   * API refused in a 422 response, and returns whether the form shows any
   * of them. If it does, `CHECK_THE_FORM` shows in place of the failure
   * toast; if not, the failure toast shows, so the refusal is never silent.
   */
  onFieldErrors?: (errors: Record<string, string>) => boolean
}

/**
 * Runs foreground writes, one at a time. While a write is pending, further
 * runs are ignored, so a double click sends one request. A failed write shows
 * an operation toast and leaves the caller's state as it was; a form's
 * write refused with field errors (422) hands them to the form instead.
 *
 * `reset()` drops the pending write: its response, when it arrives, is
 * ignored. Call it when the form is reset or switches to another record. The
 * runner resets itself when its component unmounts.
 */
export function useMutationRunner() {
  const toasts = useToasts()
  const isPending = ref(false)
  let current = 0

  async function run<Result>({ execute, onSuccess, success, failure, onFieldErrors }: MutationRun<Result>): Promise<void> {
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
      const fieldErrors = onFieldErrors && fieldErrorsOf(error)
      if (fieldErrors && onFieldErrors(fieldErrors)) {
        toasts.show('error', CHECK_THE_FORM)
        return
      }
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

/** The first message for each field of a 422 response with Laravel's validation body, if `error` is one. */
function fieldErrorsOf(error: unknown): Record<string, string> | undefined {
  if (!isAxiosError(error) || error.response?.status !== 422) return undefined
  const errors: unknown = error.response.data?.errors
  if (typeof errors !== 'object' || errors === null) return undefined
  const first: Record<string, string> = {}
  for (const [field, messages] of Object.entries(errors)) {
    const message = Array.isArray(messages) ? messages[0] : messages
    if (typeof message === 'string') first[field] = message
  }
  return Object.keys(first).length > 0 ? first : undefined
}
