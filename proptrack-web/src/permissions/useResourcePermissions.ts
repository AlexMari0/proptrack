import { computed, type ComputedRef } from 'vue'
import { useAuthStore } from '@/stores/auth'
import type { Ability } from './registry'

/**
 * Answers named class-level permission checks from the authenticated user's
 * `abilities`. While the user is still loading, `isLoading` is true and every
 * check is false: callers wait for it before denying access.
 *
 *     const { isLoading, allowed } = useResourcePermissions({ create: R.tenants.create })
 */
export function useResourcePermissions<Name extends string>(checks: Record<Name, Ability>): {
  isLoading: ComputedRef<boolean>
  allowed: ComputedRef<Record<Name, boolean>>
} {
  const auth = useAuthStore()

  const isLoading = computed(() => auth.isAuthenticated && auth.user === null)
  const allowed = computed(() => {
    const abilities = auth.user?.abilities ?? {}
    const entries = (Object.entries(checks) as [Name, Ability][]).map(
      ([name, { resource, action }]) => [name, abilities[resource]?.[action] === true] as const,
    )
    return Object.fromEntries(entries) as Record<Name, boolean>
  })

  return { isLoading, allowed }
}
