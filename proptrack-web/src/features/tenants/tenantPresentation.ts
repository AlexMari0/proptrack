import type { Badge } from '@/ui/display'
import type { Tenant } from '@/types/tenant'

/** A KTP number with its middle eight digits hidden. */
export function maskKtp(ktp: string): string {
  if (!ktp || ktp.length !== 16) return ktp
  return `${ktp.slice(0, 4)} **** **** ${ktp.slice(12)}`
}

/** A Tenant's Contract status, as the Tenants list and record page show it. */
export function contractStatusBadge(tenant: Tenant): Badge {
  return tenant.active_contract ? { label: 'Active', tone: 'positive' } : { label: 'No contract', tone: 'neutral' }
}
