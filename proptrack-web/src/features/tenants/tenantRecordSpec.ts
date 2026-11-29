import { h } from 'vue'
import type { Tenant } from '@/types/tenant'
import type { RecordFieldSpec, RecordSpec } from '@/ui/record/recordSpec'
import TenantActiveContract from './TenantActiveContract.vue'
import TenantAvatar from './TenantAvatar.vue'
import TenantInvoices from './TenantInvoices.vue'
import { tenantFields, type TenantDraft } from './tenantFields'
import { contractStatusBadge, maskKtp } from './tenantPresentation'

interface TenantRecordSpecInput {
  mode: 'view' | 'edit'
  remove: { isPending: boolean; ask: () => void }
  edit: { isPending: boolean; discard: () => void }
  /** Which sections the user's abilities allow. */
  sees: { contracts: boolean; invoices: boolean }
}

const viewFields: RecordFieldSpec<Tenant, TenantDraft>[] = [
  { id: 'phone', label: tenantFields.phone.label, type: 'text', accessor: (tenant) => tenant.phone },
  { id: 'ktp', label: tenantFields.id_card_number.label, type: 'text', variant: 'mono', accessor: (tenant) => maskKtp(tenant.id_card_number) },
  { id: 'emergency_contact_name', label: tenantFields.emergency_contact_name.label, type: 'text', accessor: (tenant) => tenant.emergency_contact_name },
  { id: 'emergency_contact_phone', label: tenantFields.emergency_contact_phone.label, type: 'text', accessor: (tenant) => tenant.emergency_contact_phone },
  { id: 'created_at', label: 'Added', type: 'date', accessor: (tenant) => tenant.created_at },
]

const editFields: RecordFieldSpec<Tenant, TenantDraft>[] = [
  { id: 'name', editor: { field: 'name', type: 'text' } },
  { id: 'email', editor: { field: 'email', type: 'email' } },
  { id: 'phone', editor: { field: 'phone', type: 'tel' } },
  { id: 'ktp', editor: { field: 'id_card_number', type: 'text', variant: 'mono' } },
  { id: 'emergency_contact_name', editor: { field: 'emergency_contact_name', type: 'text' } },
  { id: 'emergency_contact_phone', editor: { field: 'emergency_contact_phone', type: 'tel' } },
]

/**
 * What the Tenant record page shows. In view mode, Edit is offered only
 * where `can.update` allows it and Delete only where `can.delete` does; in
 * edit mode the Tenant's fields are edited in place, with Save and Discard.
 * The Contract and Invoice sections show only to users who may see
 * Contracts and Invoices.
 */
export function tenantRecordSpec({ mode, remove, edit, sees }: TenantRecordSpecInput): RecordSpec<Tenant, TenantDraft> {
  return {
    id: 'tenant',
    mode,
    header: {
      title: (tenant) => tenant.name,
      subtitle: (tenant) => tenant.email,
      media: (tenant) => h(TenantAvatar, { name: tenant.name }),
      identifier: (tenant) => maskKtp(tenant.id_card_number),
      badges: (tenant) => [contractStatusBadge(tenant)],
      actions:
        mode === 'edit'
          ? [
              { id: 'discard', kind: 'button', label: 'Discard changes', intent: 'neutral', visible: () => true, onClick: edit.discard },
              { id: 'save', kind: 'submit', label: 'Save', intent: 'primary', visible: () => true, isPending: edit.isPending },
            ]
          : [
              {
                id: 'edit',
                kind: 'link',
                label: 'Edit',
                intent: 'neutral',
                visible: (tenant) => tenant.can.update,
                to: (tenant) => ({ name: 'tenant-edit', params: { id: tenant.id } }),
                replace: true,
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
      fields: mode === 'edit' ? editFields : viewFields,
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
