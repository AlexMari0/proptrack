import type { TenantFilters } from '@/types/tenant'

/** Vue Query keys for Tenants. Invalidate `tenantKeys.all` after any Tenant write. */
export const tenantKeys = {
  all: ['tenants'] as const,
  list: (filters: Partial<TenantFilters>) => ['tenants', 'list', filters] as const,
  detail: (id: string) => ['tenants', 'detail', id] as const,
}
