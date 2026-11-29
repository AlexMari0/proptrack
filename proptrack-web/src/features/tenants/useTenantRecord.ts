import { computed, ref, watch, type Ref } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { isAxiosError } from 'axios'
import { tenantService } from '@/services/tenantService'
import type { UpdateTenantPayload } from '@/types/tenant'
import { useDraft } from '@/ui/draft/useDraft'
import { validateFields, type FieldErrors } from '@/ui/fields/fields'
import { useMutationRunner } from '@/ui/mutation/useMutationRunner'
import type { RecordForm } from '@/ui/record/recordSpec'
import { tenantKeys } from './queries'
import { tenantDraftOf, tenantFields, type TenantDraft } from './tenantFields'

interface Options {
  /** Whether the page asks to edit the Tenant, as on `/tenants/:id/edit`. */
  wantsEdit: Ref<boolean>
  /** Whether the user may see Tenants at all; nothing loads until they may. */
  enabled: Ref<boolean>
  /** Where to go once the Tenant is deleted. */
  listLocation: Ref<RouteLocationRaw>
}

/**
 * The controller of one Tenant's record page: its record, its load states,
 * its Edit and its Delete actions. `id` may change while the page stays
 * mounted; the record then shows as loading rather than as the previous
 * Tenant, and the previous Tenant's draft and pending writes are forgotten.
 *
 * The page edits when it asks to and the Tenant may be updated. The draft
 * starts from the saved Tenant once it has loaded.
 */
export function useTenantRecord(id: Ref<string>, { wantsEdit, enabled, listLocation }: Options) {
  const router = useRouter()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: computed(() => tenantKeys.detail(id.value)),
    queryFn: async () => (await tenantService.get(id.value)).data,
    enabled,
  })
  const tenant = computed(() => query.data.value)

  const deleting = useMutationRunner()
  const saving = useMutationRunner()
  const isConfirmingDelete = ref(false)

  const isEditing = computed(() => wantsEdit.value && tenant.value?.id === id.value && tenant.value.can.update)
  const { draft, isChanged, start, restore, clear } = useDraft<TenantDraft>()
  const errors = ref<FieldErrors<TenantDraft>>({})

  watch(id, () => {
    deleting.reset()
    saving.reset()
    isConfirmingDelete.value = false
    clear()
  })

  // Starts the draft on entering edit mode, or once the Tenant has loaded
  // there; a refetch while editing leaves the draft alone.
  watch(
    isEditing,
    (editing) => {
      errors.value = {}
      if (editing && tenant.value) start(tenantDraftOf(tenant.value))
      else clear()
    },
    { immediate: true },
  )

  const form = computed<RecordForm<TenantDraft> | undefined>(() =>
    isEditing.value && draft.value
      ? {
          definitions: tenantFields,
          draft: draft.value,
          errors: errors.value,
          set: (field, value) => {
            draft.value![field] = value
            if (errors.value[field]) errors.value = { ...errors.value, [field]: undefined }
          },
          submit: () => void edit.save(),
        }
      : undefined,
  )

  const edit = {
    form,
    isChanged,
    isPending: saving.isPending,
    /** Restores the saved values and leaves edit mode. */
    discard() {
      restore()
      saving.reset()
      errors.value = {}
      void router.replace({ name: 'tenant-detail', params: { id: id.value } })
    },
    /** Saves a valid draft, then shows the saved Tenant. */
    async save() {
      const target = tenant.value
      if (!target || !draft.value || saving.isPending.value) return
      errors.value = validateFields(tenantFields, draft.value)
      if (Object.keys(errors.value).length > 0) return
      const payload = toUpdatePayload(draft.value)
      await saving.run({
        execute: async () => {
          const saved = (await tenantService.update(target.id, payload)).data
          queryClient.setQueryData(tenantKeys.detail(saved.id), saved)
          await queryClient.invalidateQueries({ queryKey: tenantKeys.all })
          return saved
        },
        onSuccess: async (saved) => {
          // The saved values are the draft's new start, so leaving edit
          // mode is not leaving a change.
          start(tenantDraftOf(saved))
          await router.replace({ name: 'tenant-detail', params: { id: saved.id } })
        },
        onFieldErrors: (refused) => {
          errors.value = Object.fromEntries(Object.entries(refused).filter(([field]) => field in tenantFields))
          return Object.keys(errors.value).length > 0
        },
        success: `${payload.name} was saved`,
        failure: `Couldn't save ${target.name}. Try again.`,
      })
    },
  }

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
    edit,
    remove,
  }
}

/**
 * The update request for `draft`: every field the user edits, trimmed.
 * An emptied field is sent empty, so clearing a value saves it cleared.
 */
function toUpdatePayload(draft: TenantDraft): UpdateTenantPayload {
  return {
    name: draft.name.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    id_card_number: draft.id_card_number.trim(),
    emergency_contact_name: draft.emergency_contact_name.trim(),
    emergency_contact_phone: draft.emergency_contact_phone.trim(),
  }
}
