import { http, HttpResponse } from 'msw'
import type { Tenant } from '@/types/tenant'
import { anInvoiceList } from './fixtures'
import { apiUrl, server } from './server'

/** Serves an empty Invoice list for any Tenant, as the Tenant record page's Invoices section loads it. */
export function serveNoInvoices() {
  server.use(http.get(apiUrl('/api/v1/invoices'), () => HttpResponse.json(anInvoiceList([]))))
}

/** Serves each Tenant from the fake record endpoint, and an empty Invoice list for any Tenant. */
export function serveTenant(...tenants: Tenant[]) {
  server.use(
    http.get(apiUrl('/api/v1/tenants/:id'), ({ params }) => {
      const tenant = tenants.find((t) => t.id === params.id)
      return tenant
        ? HttpResponse.json({ data: tenant, message: 'Success' })
        : HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }),
  )
  serveNoInvoices()
}
