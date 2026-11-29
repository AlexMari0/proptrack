import type { InvoiceFilters } from '@/types/invoice'

/** Vue Query keys for Invoices. Invalidate `invoiceKeys.all` after any Invoice write. */
export const invoiceKeys = {
  all: ['invoices'] as const,
  list: (filters: Partial<InvoiceFilters>) => ['invoices', 'list', filters] as const,
}
