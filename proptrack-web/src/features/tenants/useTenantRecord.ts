import { computed, ref, watch, type Ref } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { isAxiosError } from 'axios'
import { tenantService } from '@/services/tenantService'
import { useMutationRunner } from '@/ui/mutation/useMutationRunner'
import { tenantKeys } from './queries'

interface Options {
  /** Whether the user may see Tenants at all; nothing loads until they may. */
  enabled: Ref<boolean>
  /** Where to go once the Tenant is deleted. */
  listLocation: Ref<RouteLocationRaw>
}

/**
 * The controller of one Tenant's record page: its record, its load states,
 * and its Delete action. `id` may change while the page stays mounted; the
 * record then shows as loading rather than as the previous Tenant, and a
 * pending delete of the previous Tenant is forgotten.
 */
export function useTenantRecord(id: Ref<string>, { enabled, listLocation }: Options) {
  const router = useRouter()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: computed(() => tenantKeys.detail(id.value)),
    queryFn: async () => (await tenantService.get(id.value)).data,
    enabled,
  })
  const tenant = computed(() => query.data.value)

  const deleting = useMutationRunner()
  const isConfirmingDelete = ref(false)

  watch(id, () => {
    deleting.reset()
    isConfirmingDelete.value = false
  })

  const remove = {
    isConfirming: isConfirmingDelete,
    isPending: deleting.isPending,
    /** Opens the confirmation. */
    ask() {
      isConfirmingDelete.value = true
    },
    cancel() {
      isConfirmingDelete.value = false
    },
    async confirm() {
      const target = tenant.value
      // The runner ignores a second run too; returning here also keeps the
      // dialog open until the first one settles.
      if (!target || deleting.isPending.value) return
      await deleting.run({
        execute: async () => {
          await tenantService.remove(target.id)
          // Part of the write, so the cache learns of the delete even when the
          // user has moved on and its response is ignored. Every Tenant query
          // goes stale without refetching this page's own record, which no
          // longer exists; the list refetches as it mounts.
          await queryClient.invalidateQueries({ queryKey: tenantKeys.all, refetchType: 'none' })
        },
        onSuccess: () => {
          void router.push(listLocation.value)
        },
        success: `${target.name} was deleted`,
        failure: (error) =>
          isAxiosError(error) && error.response?.status === 403
            ? `${target.name} can't be deleted. A Tenant with a Contract history is kept, so the history is never lost.`
            : `Couldn't delete ${target.name}. Try again.`,
      })
      isConfirmingDelete.value = false
    },
  }

  return {
    tenant,
    isLoading: computed(() => query.isPending.value && enabled.value),
    isError: computed(() => query.isError.value),
    isNotFound: computed(() => isAxiosError(query.error.value) && query.error.value.response?.status === 404),
    reload: () => query.refetch(),
    remove,
  }
}
