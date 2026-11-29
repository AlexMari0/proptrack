import { h } from 'vue'
import type { Tenant } from '@/types/tenant'
import type { RecordSpec } from '@/ui/record/recordSpec'
import TenantActiveContract from './TenantActiveContract.vue'
import TenantAvatar from './TenantAvatar.vue'
import TenantInvoices from './TenantInvoices.vue'
import { contractStatusBadge, maskKtp } from './tenantPresentation'

interface TenantRecordSpecInput {
  remove: { isPending: boolean; ask: () => void }
  /** Which sections the user's abilities allow. */
  sees: { contracts: boolean; invoices: boolean }
}

/**
 * What the Tenant record page shows in view mode. Delete is offered only
 * where `can.delete` allows it; the Contract and Invoice sections only to
 * users who may see Contracts and Invoices.
 */
export function tenantRecordSpec({ remove, sees }: TenantRecordSpecInput): RecordSpec<Tenant> {
  return {
    id: 'tenant',
    mode: 'view',
    header: {
      title: (tenant) => tenant.name,
      subtitle: (tenant) => tenant.email,
      media: (tenant) => h(TenantAvatar, { name: tenant.name }),
      identifier: (tenant) => maskKtp(tenant.id_card_number),
      badges: (tenant) => [contractStatusBadge(tenant)],
      actions: [
        {
          id: 'edit',
          kind: 'link',
          label: 'Edit',
          intent: 'neutral',
          visible: (tenant) => tenant.can.update,
          to: (tenant) => ({ name: 'tenant-edit', params: { id: tenant.id } }),
        },
        {
          id: 'delete',
          kind: 'button',
          label: 'Delete',
          intent: 'destructive',
          visible: (tenant) => tenant.can.delete,
          isPending: remove.isPending,
          onClick: remove.ask,
        },
      ],
      fields: [
        { id: 'phone', label: 'Phone', type: 'text', accessor: (tenant) => tenant.phone },
        { id: 'ktp', label: 'KTP number', type: 'text', variant: 'mono', accessor: (tenant) => maskKtp(tenant.id_card_number) },
        { id: 'emergency_contact_name', label: 'Emergency contact', type: 'text', accessor: (tenant) => tenant.emergency_contact_name },
        { id: 'emergency_contact_phone', label: 'Emergency phone', type: 'text', accessor: (tenant) => tenant.emergency_contact_phone },
        { id: 'created_at', label: 'Added', type: 'date', accessor: (tenant) => tenant.created_at },
      ],
    },
    sections: [
      {
        id: 'active-contract',
        title: 'Active contract',
        visible: () => sees.contracts,
        content: (tenant) => h(TenantActiveContract, { contract: tenant.active_contract }),
      },
      {
        id: 'invoices',
        title: 'Invoices & payment history',
        visible: () => sees.invoices,
        content: (tenant) => h(TenantInvoices, { tenantId: tenant.id }),
      },
    ],
  }
}
