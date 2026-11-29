import type { FieldDefinitions } from '@/ui/fields/fields'
import type { StoreTenantPayload, Tenant } from '@/types/tenant'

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

/** The draft a new Tenant starts from. */
export function newTenantDraft(): TenantDraft {
  return {
    name: '',
    email: '',
    phone: '',
    id_card_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
  }
}

/**
 * The create or update request for `draft`: every field the user writes,
 * trimmed. An emptied field is sent empty, so clearing a value saves it
 * cleared.
 */
export function tenantPayloadOf(draft: TenantDraft): StoreTenantPayload {
  return {
    name: draft.name.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    id_card_number: draft.id_card_number.trim(),
    emergency_contact_name: draft.emergency_contact_name.trim(),
    emergency_contact_phone: draft.emergency_contact_phone.trim(),
  }
}
