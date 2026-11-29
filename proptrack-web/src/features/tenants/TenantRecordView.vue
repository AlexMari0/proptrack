<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { R } from '@/permissions/registry'
import { useResourcePermissions } from '@/permissions/useResourcePermissions'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import UnsavedChangesDialog from '@/ui/guard/UnsavedChangesDialog.vue'
import { useUnsavedChangesGuard } from '@/ui/guard/useUnsavedChangesGuard'
import NoAccessState from '@/ui/NoAccessState.vue'
import DetailPage from '@/ui/record/DetailPage.vue'
import { useListReturn } from '@/ui/record/useListReturn'
import { tenantRecordSpec } from './tenantRecordSpec'
import { useTenantRecord } from './useTenantRecord'

const route = useRoute()
const id = computed(() => route.params.id as string)

const { isLoading: permissionsLoading, allowed } = useResourcePermissions({
  list: R.tenants.viewAny,
  contracts: R.contracts.viewAny,
  invoices: R.invoices.viewAny,
})

const listLocation = useListReturn('tenants')
const record = useTenantRecord(id, {
  wantsEdit: computed(() => route.name === 'tenant-edit'),
  enabled: computed(() => allowed.value.list),
  listLocation,
})
const unsavedChanges = useUnsavedChangesGuard(record.edit.isChanged)

const spec = computed(() =>
  tenantRecordSpec({
    mode: record.edit.form.value ? 'edit' : 'view',
    remove: { isPending: record.remove.isPending.value, ask: record.remove.ask },
    edit: { isPending: record.edit.isPending.value, discard: record.edit.discard },
    sees: { contracts: allowed.value.contracts, invoices: allowed.value.invoices },
  }),
)
</script>

<template>
  <div v-if="permissionsLoading" class="page-content" aria-busy="true" />

  <NoAccessState v-else-if="!allowed.list" title="Tenants" />

  <template v-else>
    <DetailPage
      :spec="spec"
      :record="record.tenant.value"
      :form="record.edit.form.value"
      :is-loading="record.isLoading.value"
      :is-error="record.isError.value"
      :is-not-found="record.isNotFound.value"
      noun="tenant"
      :back="{ label: 'Back to tenants', to: listLocation }"
      @retry="record.reload()"
    />

    <ConfirmDialog
      :open="record.remove.isConfirming.value"
      intent="destructive"
      :title="`Delete ${record.tenant.value?.name}?`"
      message="This removes the Tenant for good. It can't be undone."
      confirm-label="Delete"
      :is-pending="record.remove.isPending.value"
      @confirm="record.remove.confirm()"
      @cancel="record.remove.cancel()"
    />

    <UnsavedChangesDialog :guard="unsavedChanges" />
  </template>
</template>
