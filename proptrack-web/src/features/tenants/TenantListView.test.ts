import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { apiUrl, server } from '@/test/server'
import { aTenant, aTenantList, anOwner } from '@/test/fixtures'
import { mountAt, settle } from '@/test/mountAt'
import type { Tenant } from '@/types/tenant'
import type { Router } from 'vue-router'
import { flushPromises } from '@vue/test-utils'
import { useAuthStore } from '@/stores/auth'

/** Serves `tenants` from the fake list endpoint, recording each request's query string. */
function serveTenants(tenants: Tenant[] | ((url: URL) => Tenant[]), meta = {}) {
  const requests: URLSearchParams[] = []
  server.use(
    http.get(apiUrl('/api/v1/tenants'), ({ request }) => {
      const url = new URL(request.url)
      requests.push(url.searchParams)
      const rows = typeof tenants === 'function' ? tenants(url) : tenants
      return HttpResponse.json({ ...aTenantList(rows), meta: { ...aTenantList(rows).meta, ...meta } })
    }),
  )
  return requests
}

describe('Tenants list', () => {
  it('shows the Tenants the API returns', async () => {
    serveTenants([
      aTenant({ name: 'Siti Rahayu', email: 'siti@example.com' }),
      aTenant({ name: 'Budi Santoso', email: 'budi@example.com' }),
    ])

    const view = await mountAt('/tenants')

    const rows = view.findAll('tbody tr').map((row) => row.text())
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain('Siti Rahayu')
    expect(rows[0]).toContain('siti@example.com')
    expect(rows[1]).toContain('Budi Santoso')
    expect(rows[1]).toContain('budi@example.com')
  })

  it('loads the search, status filter and page given in the URL', async () => {
    const requests = serveTenants([aTenant({ name: 'Siti Rahayu' })], { current_page: 2, last_page: 3 })

    const view = await mountAt('/tenants?search=siti&status=active&page=2')

    expect(requests.map((q) => Object.fromEntries(q))).toEqual([
      expect.objectContaining({ search: 'siti', status: 'active', page: '2' }),
    ])
    expect((view.find('input[type="search"]').element as HTMLInputElement).value).toBe('siti')
    expect(view.find('[aria-pressed="true"]').text()).toBe('Active')
    expect(view.text()).toContain('Page 2 of 3')
  })

  it('writes the search, status filter and page to the URL, and Back restores them', async () => {
    const requests = serveTenants([aTenant()], { last_page: 2 })
    const view = await mountAt('/tenants')
    const router = view.vm.$router

    await view.find('input[type="search"]').setValue('siti')
    await view.find('form[role="search"]').trigger('submit')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/tenants?search=siti')

    await view.findAll('[role="group"] button').find((tab) => tab.text() === 'Inactive')!.trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/tenants?search=siti&status=inactive')

    await view.find('button[aria-label="Next page"]').trigger('click')
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/tenants?search=siti&status=inactive&page=2')
    expect(Object.fromEntries(requests.at(-1)!)).toMatchObject({ search: 'siti', status: 'inactive', page: '2' })

    router.back()
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/tenants?search=siti&status=inactive')
    expect(view.find('[aria-pressed="true"]').text()).toBe('Inactive')
    expect((view.find('input[type="search"]').element as HTMLInputElement).value).toBe('siti')
  })

  it('opens a Tenant from its row or View, and its edit page from Edit', async () => {
    serveTenants([aTenant({ id: 'tenant-42', name: 'Siti Rahayu' })])
    const view = await mountAt('/tenants')
    const opened = recordNavigations(view.vm.$router)

    await view.find('tbody tr td').trigger('click')
    await view.find('tbody a[aria-label="View"]').trigger('click')
    await view.find('tbody a[aria-label="Edit"]').trigger('click')
    await settle()

    expect(opened).toEqual(['/tenants/tenant-42', '/tenants/tenant-42', '/tenants/tenant-42/edit'])
  })

  it('offers Add only when the user may create Tenants', async () => {
    serveTenants([aTenant()])
    const owner = await mountAt('/tenants')
    expect(owner.find('a.btn-primary').text()).toContain('Add tenant')

    const agent = await mountAt('/tenants', { user: anAgent() })
    expect(agent.text()).not.toContain('Add tenant')
  })

  it('leaves Edit out of the rows the user may not update', async () => {
    serveTenants([
      aTenant({ name: 'Editable', can: { update: true, delete: false } }),
      aTenant({ name: 'Read only', can: { update: false, delete: false } }),
    ])

    const view = await mountAt('/tenants')

    const [editable, readOnly] = view.findAll('tbody tr')
    expect(editable!.find('a[aria-label="Edit"]').exists()).toBe(true)
    expect(readOnly!.find('a[aria-label="Edit"]').exists()).toBe(false)
    expect(readOnly!.find('a[aria-label="View"]').exists()).toBe(true)
  })
})

describe('Tenants list states', () => {
  it('tells "no Tenants yet" apart from "no match", offering Add only for the first', async () => {
    serveTenants([])

    const none = await mountAt('/tenants')
    expect(none.text()).toContain('No tenants yet')
    expect(none.find('.empty-state a').text()).toBe('Add tenant')

    const noMatch = await mountAt('/tenants?search=zzz')
    expect(noMatch.text()).toContain('No tenants match')
    expect(noMatch.find('.empty-state a').exists()).toBe(false)
  })

  it('shows a placeholder while the list loads', async () => {
    const response = deferred()
    server.use(
      http.get(apiUrl('/api/v1/tenants'), async () => {
        await response.promise
        return HttpResponse.json(aTenantList([aTenant({ name: 'Siti Rahayu' })]))
      }),
    )

    const view = await mountAt('/tenants', { settle: false })
    expect(view.find('[aria-label="Loading"]').exists()).toBe(true)

    response.resolve()
    await settle()
    expect(view.find('[aria-label="Loading"]').exists()).toBe(false)
    expect(view.text()).toContain('Siti Rahayu')
  })

  it('shows a load error, and loads again on Try again', async () => {
    serveTenants([aTenant({ name: 'Siti Rahayu' })])
    server.use(http.get(apiUrl('/api/v1/tenants'), () => HttpResponse.json({ message: 'Server Error' }, { status: 500 }), { once: true }))

    const view = await mountAt('/tenants')
    expect(view.find('[role="alert"]').text()).toContain("Couldn't load the tenants")

    await view.find('[role="alert"] button').trigger('click')
    await settle()
    expect(view.find('[role="alert"]').exists()).toBe(false)
    expect(view.text()).toContain('Siti Rahayu')
  })
})

describe('Tenants list access', () => {
  it('shows the no-access state to a user who may not list Tenants, without loading them', async () => {
    const requests = serveTenants([aTenant()])

    const view = await mountAt('/tenants', { user: aTenantAccount() })

    expect(view.text()).toContain("You don't have access to Tenants")
    expect(requests).toHaveLength(0)
    expect(view.find('table').exists()).toBe(false)
  })

  it('never shows the previous account\'s Tenants after logging out', async () => {
    serveTenants([aTenant({ name: 'Siti Rahayu' })])
    const view = await mountAt('/tenants')
    const router = view.vm.$router
    expect(view.text()).toContain('Siti Rahayu')

    await router.push('/tenants/new')
    const auth = useAuthStore()
    auth.logoutState()
    auth.loginState(anOwner({ id: 2, name: 'Other Owner' }), 'other-token')

    const response = deferred()
    server.use(
      http.get(apiUrl('/api/v1/tenants'), async () => {
        await response.promise
        return HttpResponse.json(aTenantList([aTenant({ name: 'Budi Santoso' })]))
      }),
    )
    await router.push('/tenants')
    await flushPromises()
    expect(view.text()).not.toContain('Siti Rahayu')

    response.resolve()
    await settle()
    expect(view.text()).toContain('Budi Santoso')
    expect(view.text()).not.toContain('Siti Rahayu')
  })
})

/** An Agent: may list Tenants but not create them. */
function anAgent() {
  const owner = anOwner()
  return anOwner({
    name: 'Agus Agent',
    roles: ['agent'],
    abilities: { ...owner.abilities, tenants: { viewAny: true, create: false } },
  })
}

/** A Tenant account: may not list Tenants. */
function aTenantAccount() {
  const owner = anOwner()
  return anOwner({
    name: 'Tia Tenant',
    roles: ['tenant'],
    abilities: { ...owner.abilities, tenants: { viewAny: false, create: false } },
  })
}

/**
 * Records where each navigation was headed and stops it there, so a test sees
 * what a click opens without loading the page it opens.
 */
function recordNavigations(router: Router): string[] {
  const opened: string[] = []
  router.beforeEach((to) => {
    opened.push(to.fullPath)
    return false
  })
  return opened
}

/** A promise to resolve later, for holding a response back. */
function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => { resolve = done })
  return { promise, resolve }
}
