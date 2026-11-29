import type { RouteLocationRaw } from 'vue-router'
import type { CreateSpec } from '@/ui/record/createSpec'
import type { TenantDraft } from './tenantFields'

interface TenantCreateSpecInput {
  create: { isPending: boolean }
  reset: () => void
  /** Where Cancel goes. */
  cancelTo: RouteLocationRaw
}

/** What the page for a new Tenant shows: its fields, with Cancel, Reset and Create. */
export function tenantCreateSpec({ create, reset, cancelTo }: TenantCreateSpecInput): CreateSpec<TenantDraft> {
  return {
    id: 'tenant-create',
    mode: 'create',
    header: {
      title: 'Add tenant',
      subtitle: 'Register a Tenant to give them a Contract.',
      actions: [
        { id: 'cancel', kind: 'link', label: 'Cancel', intent: 'neutral', to: cancelTo },
        { id: 'reset', kind: 'button', label: 'Reset', intent: 'neutral', onClick: reset },
        { id: 'create', kind: 'submit', label: 'Create tenant', intent: 'primary', isPending: create.isPending },
      ],
    },
    sections: [
      {
        id: 'personal',
        title: 'Personal information',
        fields: [
          { field: 'name', type: 'text', placeholder: 'e.g. Ani Wijaya' },
          { field: 'email', type: 'email', placeholder: 'ani@example.com' },
          { field: 'phone', type: 'tel', placeholder: '081234567890' },
          { field: 'id_card_number', type: 'text', variant: 'mono', placeholder: '16-digit KTP number' },
        ],
      },
      {
        id: 'emergency',
        title: 'Emergency contact',
        fields: [
          { field: 'emergency_contact_name', type: 'text', placeholder: 'e.g. Budi Wijaya' },
          { field: 'emergency_contact_phone', type: 'tel', placeholder: '081234567890' },
        ],
      },
    ],
  }
}
