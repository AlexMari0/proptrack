import type { FieldDefinitions } from '@/ui/fields/fields'
import type { Tenant } from '@/types/tenant'

/** The values of a Tenant a user writes, as a draft holds them. */
export interface TenantDraft {
  name: string
  email: string
  phone: string
  id_card_number: string
  emergency_contact_name: string
  emergency_contact_phone: string
}

/** The Tenant's fields, with the rules the API holds them to. */
export const tenantFields: FieldDefinitions<TenantDraft> = {
  name: { label: 'Full name', required: true, maxLength: 255 },
  email: { label: 'Email', required: true, maxLength: 255, format: { type: 'email' } },
  phone: { label: 'Phone', required: true, maxLength: 20 },
  id_card_number: { label: 'KTP number', required: true, format: { type: 'digits', length: 16 } },
  emergency_contact_name: { label: 'Emergency contact', required: true, maxLength: 255 },
  emergency_contact_phone: { label: 'Emergency phone', required: true, maxLength: 20 },
}

/** A draft of the saved `tenant`. */
export function tenantDraftOf(tenant: Tenant): TenantDraft {
  return {
    name: tenant.name,
    email: tenant.email,
    phone: tenant.phone,
    id_card_number: tenant.id_card_number,
    emergency_contact_name: tenant.emergency_contact_name,
    emergency_contact_phone: tenant.emergency_contact_phone,
  }
}
