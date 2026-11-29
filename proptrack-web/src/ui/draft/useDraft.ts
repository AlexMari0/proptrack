import { computed, ref, shallowRef, toRaw, type Ref } from 'vue'

/**
 * A form's draft and the values it started from. The draft has changed
 * while its values differ from where it started; changing a value and
 * changing it back is no change. `start` sets new starting values, such as
 * a record once it has loaded or once it is saved; `restore` returns to them.
 */
export function useDraft<Draft extends object>() {
  const initial = shallowRef<Draft>()
  const draft = ref<Draft>() as Ref<Draft | undefined>

  return {
    /** The draft, or undefined before it starts. */
    draft,
    isChanged: computed(() => draft.value !== undefined && !sameValue(initial.value, draft.value)),
    start(values: Draft) {
      initial.value = clone(values)
      draft.value = clone(values)
    },
    restore() {
      if (initial.value) draft.value = clone(initial.value)
    },
    clear() {
      initial.value = undefined
      draft.value = undefined
    },
  }
}

function clone<T>(value: T): T {
  return structuredClone(toRaw(value))
}

/** Whether two plain values are equal, comparing arrays and objects by their contents. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const aKeys = Object.keys(a)
  const bKeys = Object.keys(b)
  return (
    aKeys.length === bKeys.length &&
    aKeys.every((key) => sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  )
}
