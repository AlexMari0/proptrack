<script setup lang="ts">
import { computed } from 'vue'
import { R } from '@/permissions/registry'
import { useResourcePermissions } from '@/permissions/useResourcePermissions'
import UnsavedChangesDialog from '@/ui/guard/UnsavedChangesDialog.vue'
import { useUnsavedChangesGuard } from '@/ui/guard/useUnsavedChangesGuard'
import NoAccessState from '@/ui/NoAccessState.vue'
import DetailPage from '@/ui/record/DetailPage.vue'
import { useListReturn } from '@/ui/record/useListReturn'
import { tenantCreateSpec } from './tenantCreateSpec'
import { useTenantCreate } from './useTenantCreate'

const { isLoading: permissionsLoading, allowed } = useResourcePermissions({ create: R.tenants.create })

const listLocation = useListReturn('tenants')
const newTenant = useTenantCreate({ allowed: computed(() => allowed.value.create) })
const unsavedChanges = useUnsavedChangesGuard(newTenant.isChanged)

const spec = computed(() =>
  tenantCreateSpec({
    create: { isPending: newTenant.create.isPending.value },
    reset: newTenant.reset,
    cancelTo: listLocation.value,
  }),
)
</script>

<template>
  <div v-if="permissionsLoading" class="page-content" aria-busy="true" />

  <NoAccessState v-else-if="!allowed.create" title="Tenants" />

  <template v-else>
    <DetailPage
      :spec="spec"
      :form="newTenant.form.value"
      noun="tenant"
      :back="{ label: 'Back to tenants', to: listLocation }"
    />

    <UnsavedChangesDialog :guard="unsavedChanges" />
  </template>
</template>
