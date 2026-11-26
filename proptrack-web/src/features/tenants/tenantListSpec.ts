import { h } from 'vue'
import type { Tenant } from '@/types/tenant'
import { R } from '@/permissions/registry'
import type { ListSpec } from '@/ui/list/listSpec'
import TenantNameCell from './TenantNameCell.vue'

/** A KTP number with its middle eight digits hidden. */
export function maskKtp(ktp: string): string {
  if (!ktp || ktp.length !== 16) return ktp
  return `${ktp.slice(0, 4)} **** **** ${ktp.slice(12)}`
}

/**
 * What the Tenants list shows. The list renders only for users who may list
 * Tenants, and that ability is also what allows viewing one, so View is always
 * allowed here. Edit follows each Tenant's own `can.update`.
 */
export const tenantListSpec: ListSpec<Tenant> = {
  resource: R.tenants.id,
  columns: [
    { id: 'name', label: 'Name', width: '25%', type: 'custom', render: (tenant) => h(TenantNameCell, { name: tenant.name }) },
    { id: 'email', label: 'Email', width: '23%', type: 'text', variant: 'muted', accessor: (tenant) => tenant.email },
    { id: 'phone', label: 'Phone', width: '15%', type: 'text', variant: 'muted', accessor: (tenant) => tenant.phone },
    { id: 'ktp', label: 'KTP', width: '17%', type: 'text', variant: 'mono', accessor: (tenant) => maskKtp(tenant.id_card_number) },
    {
      id: 'contract',
      label: 'Contract',
      width: '10%',
      type: 'badge',
      accessor: (tenant) =>
        tenant.active_contract ? { label: 'Active', tone: 'positive' } : { label: 'No contract', tone: 'neutral' },
    },
    { id: 'created_at', label: 'Added', width: '8%', type: 'date', accessor: (tenant) => tenant.created_at },
  ],
  search: { label: 'Search tenants', placeholder: 'Search by name or email…' },
  filters: [
    {
      id: 'status',
      label: 'Contract status',
      options: [
        { label: 'All', value: '' },
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
  ],
  actions: [
    { kind: 'view', allowed: true, to: (tenant) => ({ name: 'tenant-detail', params: { id: tenant.id } }) },
    {
      kind: 'edit',
      allowed: true,
      visible: (tenant) => tenant.can.update,
      to: (tenant) => ({ name: 'tenant-edit', params: { id: tenant.id } }),
    },
  ],
  getId: (tenant) => tenant.id,
  empty: {
    none: { title: 'No tenants yet', text: 'Add your first tenant to get started.' },
    noMatch: { title: 'No tenants match', text: 'Try a different search term or filter.' },
  },
}
