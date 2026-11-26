import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { apiUrl, server } from '@/test/server'
import { aTenant, aTenantList } from '@/test/fixtures'
import { mountAt } from '@/test/mountAt'

describe('Tenants list', () => {
  it('shows the Tenants the API returns', async () => {
    server.use(
      http.get(apiUrl('/api/v1/tenants'), () =>
        HttpResponse.json(
          aTenantList([
            aTenant({ name: 'Siti Rahayu', email: 'siti@example.com' }),
            aTenant({ name: 'Budi Santoso', email: 'budi@example.com' }),
          ]),
        ),
      ),
    )

    const view = await mountAt('/tenants')

    const rows = view.findAll('tbody tr').map((row) => row.text())
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain('Siti Rahayu')
    expect(rows[0]).toContain('siti@example.com')
    expect(rows[1]).toContain('Budi Santoso')
    expect(rows[1]).toContain('budi@example.com')
  })
})
