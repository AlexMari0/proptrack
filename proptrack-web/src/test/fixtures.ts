import type { User } from '@/types/auth'
import type { Tenant, TenantListResponse } from '@/types/tenant'

/** Class-level abilities, as `abilities` on the authenticated user (ADR 0003). */
export type Abilities = Record<string, Record<string, boolean>>

/** The authenticated user as `/auth/me` returns it, `abilities` included. */
export type UserFixture = User & { abilities: Abilities }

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
