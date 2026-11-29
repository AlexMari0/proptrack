import { computed, ref, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import { tenantService } from '@/services/tenantService'
import { useDraft } from '@/ui/draft/useDraft'
import { validateFields, type FieldErrors } from '@/ui/fields/fields'
import { useMutationRunner } from '@/ui/mutation/useMutationRunner'
import type { PageForm } from '@/ui/record/recordSpec'
import { tenantKeys } from './queries'
import { newTenantDraft, tenantFields, tenantPayloadOf, type TenantDraft } from './tenantFields'

interface Options {
  /** Whether the user may create Tenants. */
  allowed: Ref<boolean>
}

/**
 * The controller of the page for a new Tenant: its draft, which starts from
 * the defaults, its Reset, and its Create action. A created Tenant's record
 * opens; a create whose response arrives after Reset, or after the page was
 * left, changes nothing on screen.
 */
export function useTenantCreate({ allowed }: Options) {
  const router = useRouter()
  const queryClient = useQueryClient()

  const { draft, isChanged, start, restore } = useDraft<TenantDraft>()
  start(newTenantDraft())
  const errors = ref<FieldErrors<TenantDraft>>({})
  const creating = useMutationRunner()

  const form = computed<PageForm<TenantDraft>>(() => ({
    definitions: tenantFields,
    draft: draft.value!,
    errors: errors.value,
    set: (field, value) => {
      draft.value![field] = value
      if (errors.value[field]) errors.value = { ...errors.value, [field]: undefined }
    },
    submit: () => void create.submit(),
  }))

  const create = {
    allowed,
    isPending: creating.isPending,
    /** Creates a Tenant from a valid draft, then opens it. */
    async submit() {
      if (!allowed.value || !draft.value || creating.isPending.value) return
      errors.value = validateFields(tenantFields, draft.value)
      if (Object.keys(errors.value).length > 0) return
      const payload = tenantPayloadOf(draft.value)
      await creating.run({
        execute: async () => {
          const created = (await tenantService.create(payload)).data
          // Part of the write, so the cache learns of the new Tenant even
          // when its response is ignored.
          queryClient.setQueryData(tenantKeys.detail(created.id), created)
          await queryClient.invalidateQueries({ queryKey: tenantKeys.all })
          return created
        },
        onSuccess: (created) => {
          // The draft is saved, so opening the new Tenant leaves no change.
          // Not awaited: opening it unmounts this page, and the runner then
          // drops the success toast.
          start(draft.value!)
          void router.replace({ name: 'tenant-detail', params: { id: created.id } })
        },
        onFieldErrors: (refused) => {
          errors.value = Object.fromEntries(Object.entries(refused).filter(([field]) => field in tenantFields))
          return Object.keys(errors.value).length > 0
        },
        success: `${payload.name} was added`,
        failure: "Couldn't create the tenant. Try again.",
      })
    },
  }

  return {
    form,
    isChanged,
    create,
    /** Returns the form to its defaults, forgetting a create still pending. */
    reset() {
      restore()
      creating.reset()
      errors.value = {}
    },
  }
}
