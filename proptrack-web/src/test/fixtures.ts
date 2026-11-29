import type { User } from '@/types/auth'
import type { Invoice, InvoiceListResponse } from '@/types/invoice'
import type { Tenant, TenantListResponse } from '@/types/tenant'

/** The authenticated user as `/auth/me` returns it. */
export type UserFixture = User

/** An Owner, with the abilities the API's policies give an Owner. */
export function anOwner(overrides: Partial<UserFixture> = {}): UserFixture {
  return {
    id: 1,
    name: 'Olivia Owner',
    email: 'owner@example.com',
    roles: ['owner'],
    abilities: {
      tenants: { viewAny: true, create: true },
      properties: { viewAny: true, create: true },
      contracts: { viewAny: true, create: true },
      invoices: { viewAny: true },
      tickets: { viewAny: true, create: true },
      audit_logs: { viewAny: false },
    },
    ...overrides,
  }
}

let tenantSeq = 0

/** A Tenant without a Contract, as the API's Tenant resource returns it. */
export function aTenant(overrides: Partial<Tenant> = {}): Tenant {
  tenantSeq += 1
  return {
    id: `tenant-${tenantSeq}`,
    name: `Tenant ${tenantSeq}`,
    email: `tenant${tenantSeq}@example.com`,
    phone: '081234567890',
    id_card_number: '3174012345678901',
    emergency_contact_name: 'Emergency Contact',
    emergency_contact_phone: '081298765432',
    active_contract: null,
    created_at: '2026-01-15T09:00:00+07:00',
    updated_at: '2026-01-15T09:00:00+07:00',
    can: { update: true, delete: false },
    ...overrides,
  }
}

/** One page of the Tenants list endpoint's response. */
export function aTenantList(tenants: Tenant[]): TenantListResponse {
  return {
    data: tenants,
    meta: { current_page: 1, last_page: 1, per_page: 15, total: tenants.length },
    message: 'OK',
  }
}

let invoiceSeq = 0

/** An Unpaid Invoice, as the API's Invoice resource returns it. */
export function anInvoice(overrides: Partial<Invoice> = {}): Invoice {
  invoiceSeq += 1
  return {
    id: `invoice-${invoiceSeq}`,
    invoice_number: `INV-2026-${String(invoiceSeq).padStart(4, '0')}`,
    status: 'unpaid',
    is_outstanding: true,
    is_payable: true,
    amount: 2500000,
    billing_month: '2026-11',
    due_date: '2026-11-10',
    paid_at: null,
    payment_gateway: null,
    contract: { id: 'contract-1' },
    tenant: { id: 'tenant-1', name: 'Tenant 1' },
    property: { id: 'property-1', name: 'Kost Melati' },
    created_at: '2026-11-01T09:00:00+07:00',
    updated_at: '2026-11-01T09:00:00+07:00',
    can: { send: true, pay: false },
    ...overrides,
  }
}

/** One page of the Invoices list endpoint's response. */
export function anInvoiceList(invoices: Invoice[]): InvoiceListResponse {
  return {
    data: invoices,
    meta: { current_page: 1, last_page: 1, per_page: 20, total: invoices.length },
    message: 'OK',
  }
}
