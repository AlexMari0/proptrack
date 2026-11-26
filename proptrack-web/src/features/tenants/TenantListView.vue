<script setup lang="ts">
import { computed } from 'vue'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { tenantService } from '@/services/tenantService'
import type { TenantFilters } from '@/types/tenant'
import { R } from '@/permissions/registry'
import { useResourcePermissions } from '@/permissions/useResourcePermissions'
import DataTable from '@/ui/list/DataTable.vue'
import ListFilterTabs from '@/ui/list/ListFilterTabs.vue'
import ListPagination from '@/ui/list/ListPagination.vue'
import ListSearch from '@/ui/list/ListSearch.vue'
import { useListUrlState } from '@/ui/list/useListUrlState'
import NoAccessState from '@/ui/NoAccessState.vue'
import { tenantListSpec } from './tenantListSpec'
import { tenantKeys } from './queries'

const { isLoading: permissionsLoading, allowed } = useResourcePermissions({
  list: R.tenants.viewAny,
  create: R.tenants.create,
})

const spec = tenantListSpec
const list = useListUrlState(spec.filters)

const params = computed<Partial<TenantFilters>>(() => ({
  search: list.search.value,
  status: list.filters.value.status as TenantFilters['status'],
  page: list.page.value,
}))

const query = useQuery({
  queryKey: computed(() => tenantKeys.list(params.value)),
  queryFn: () => tenantService.list(params.value),
  enabled: computed(() => allowed.value.list),
  placeholderData: keepPreviousData,
})

const tenants = computed(() => query.data.value?.data ?? [])
const meta = computed(() => query.data.value?.meta)
</script>

<template>
  <div v-if="permissionsLoading" class="page-content" aria-busy="true" />

  <NoAccessState v-else-if="!allowed.list" title="Tenants" />

  <div v-else class="page-content">
    <div class="page-header">
      <div>
        <h1 class="page-title">Tenants</h1>
        <p class="page-subtitle">{{ meta ? `${meta.total} tenants registered` : 'Manage tenant profiles' }}</p>
      </div>
      <RouterLink v-if="allowed.create" :to="{ name: 'tenant-new' }" class="btn-primary">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        Add tenant
      </RouterLink>
    </div>

    <ListFilterTabs
      v-for="filter in spec.filters"
      :key="filter.id"
      :filter="filter"
      :value="list.filters.value[filter.id] ?? ''"
      @change="(value) => list.setFilter(filter.id, value)"
    />

    <ListSearch
      v-if="spec.search"
      :value="list.search.value"
      :label="spec.search.label"
      :placeholder="spec.search.placeholder"
      @search="list.setSearch"
    />

    <DataTable
      :spec="spec"
      :rows="tenants"
      :total="meta?.total"
      :is-loading="query.isPending.value"
      :is-error="query.isError.value"
      :is-filtered="list.isFiltered.value"
      @retry="query.refetch()"
    >
      <template #empty-action>
        <RouterLink v-if="allowed.create" :to="{ name: 'tenant-new' }" class="btn-primary" style="margin-top:4px">Add tenant</RouterLink>
      </template>
    </DataTable>

    <ListPagination v-if="meta" :page="meta.current_page" :last-page="meta.last_page" @change="list.setPage" />

    <!-- Onboarding tip, shown while there are very few Tenants -->
    <div v-if="meta && meta.total > 0 && meta.total < 3" class="tenant-tip-card">
      <div class="tip-card__icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A5 5 0 0 0 8 8c0 1 .3 2.5 1.5 3.5.7.8 1.3 1.5 1.5 2.5"/>
          <path d="M9 18h6M10 22h4"/>
        </svg>
      </div>
      <div class="tip-card__content">
        <h4 class="tip-card__title">Streamline Your Property Management</h4>
        <p class="tip-card__text">
          Add all active tenants to easily track monthly rent contracts, automatically generate invoices, dispatch instant WhatsApp notifications, and receive repair tickets.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tenant-tip-card {
  margin-top: 24px;
  padding: 18px 20px;
  background: linear-gradient(135deg, rgba(255,255,255,0.8), rgba(243,244,246,0.5));
  border: 1px dashed var(--g200);
  border-radius: 16px;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  box-shadow: 0 4px 20px -2px rgba(0,0,0,0.02);
  transition: transform 0.2s ease, border-color 0.2s ease;
}
.tenant-tip-card:hover { transform: translateY(-2px); border-color: var(--g400); }
.tip-card__icon {
  width: 36px;
  height: 36px;
  background: var(--g900);
  color: #fff;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.tip-card__icon svg { width: 18px; height: 18px; }
.tip-card__content { display: flex; flex-direction: column; gap: 4px; }
.tip-card__title { font-size: 0.84rem; font-weight: 600; color: var(--g900); margin: 0; }
.tip-card__text { font-size: 0.78rem; color: var(--g500); line-height: 1.5; margin: 0; }
</style>
