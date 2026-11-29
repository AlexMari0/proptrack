import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { apiUrl, server } from '@/test/server'
import { aTenant, aTenantList, anInvoice, anInvoiceList, anOwner } from '@/test/fixtures'
import { mountAt, settle } from '@/test/mountAt'
import type { Tenant } from '@/types/tenant'
import { flushPromises } from '@vue/test-utils'

/** Serves each Tenant from the fake record endpoint, and an empty Invoice list for any Tenant. */
function serveTenant(...tenants: Tenant[]) {
  server.use(
    http.get(apiUrl('/api/v1/tenants/:id'), ({ params }) => {
      const tenant = tenants.find((t) => t.id === params.id)
      return tenant
        ? HttpResponse.json({ data: tenant, message: 'Success' })
        : HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }),
    http.get(apiUrl('/api/v1/invoices'), () =>
      HttpResponse.json({ data: [], meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 }, message: 'OK' }),
    ),
  )
}

/** Serves the Tenants list endpoint. */
function serveList(tenants: () => Tenant[]) {
  server.use(http.get(apiUrl('/api/v1/tenants'), () => HttpResponse.json(aTenantList(tenants()))))
}

/** Answers Tenant deletes with `respond`, recording the id of each. */
function serveDelete(respond: () => Response) {
  const deleted: string[] = []
  server.use(
    http.delete(apiUrl('/api/v1/tenants/:id'), ({ params }) => {
      deleted.push(params.id as string)
      return respond()
    }),
  )
  return deleted
}

describe('Tenant record page', () => {
  it('shows the Tenant in its header and main fields', async () => {
    serveTenant(
      aTenant({
        id: 'tenant-42',
        name: 'Siti Rahayu',
        email: 'siti@example.com',
        phone: '081234567890',
        id_card_number: '3174012345678901',
        emergency_contact_name: 'Budi Rahayu',
        emergency_contact_phone: '081298765432',
      }),
    )

    const view = await mountAt('/tenants/tenant-42')

    expect(view.find('h1').text()).toBe('Siti Rahayu')
    expect(view.find('.page-subtitle').text()).toBe('siti@example.com')
    expect(view.find('.badge').text()).toBe('No contract')
    expect(field(view, 'Phone')).toBe('081234567890')
    expect(field(view, 'KTP number')).toBe('3174 **** **** 8901')
    expect(field(view, 'Emergency contact')).toBe('Budi Rahayu')
    expect(field(view, 'Emergency phone')).toBe('081298765432')
  })

  it('shows the shared placeholder for empty values', async () => {
    serveTenant(aTenant({ id: 'tenant-42', emergency_contact_name: '', emergency_contact_phone: '' }))

    const view = await mountAt('/tenants/tenant-42')

    expect(field(view, 'Emergency contact')).toBe('—')
    expect(field(view, 'Emergency phone')).toBe('—')
  })
})

describe('Tenant record sections', () => {
  it("shows the Tenant's active Contract", async () => {
    serveTenant(
      aTenant({
        id: 'tenant-42',
        active_contract: {
          id: 'contract-1',
          status: 'active',
          start_date: '2026-01-01',
          end_date: '2026-12-31',
          monthly_rent: 2500000,
          property: { id: 'property-1', name: 'Kost Melati' },
        },
      }),
    )

    const view = await mountAt('/tenants/tenant-42')

    const contract = section(view, 'Active contract')
    expect(contract.text()).toContain('Kost Melati')
    expect(contract.text()).toContain('1/1/2026 → 31/12/2026')
    expect(contract.text()).toMatch(/Rp\s?2\.500\.000/)
    expect(view.find('.page-header .badge').text()).toBe('Active')
  })

  it('says so when the Tenant has no active Contract', async () => {
    serveTenant(aTenant({ id: 'tenant-42', active_contract: null }))

    const view = await mountAt('/tenants/tenant-42')

    expect(section(view, 'Active contract').text()).toContain('No active contract')
  })

  it("lists the Tenant's Invoices", async () => {
    serveTenant(aTenant({ id: 'tenant-42' }))
    const requests: URLSearchParams[] = []
    server.use(
      http.get(apiUrl('/api/v1/invoices'), ({ request }) => {
        requests.push(new URL(request.url).searchParams)
        return HttpResponse.json(anInvoiceList([anInvoice({ invoice_number: 'INV-2026-0042' })]))
      }),
    )

    const view = await mountAt('/tenants/tenant-42')

    expect(requests.map((q) => q.get('tenant_id'))).toEqual(['tenant-42'])
    expect(section(view, 'Invoices & payment history').text()).toContain('INV-2026-0042')
  })

  it("keeps an Invoice load error inside its section", async () => {
    serveTenant(aTenant({ id: 'tenant-42', name: 'Siti Rahayu' }))
    server.use(http.get(apiUrl('/api/v1/invoices'), () => HttpResponse.json({ message: 'Server Error' }, { status: 500 })))

    const view = await mountAt('/tenants/tenant-42')

    expect(view.find('h1').text()).toBe('Siti Rahayu')
    expect(section(view, 'Invoices & payment history').find('[role="alert"]').text()).toContain("Couldn't load the invoices")
  })

  it('leaves out the Contract and Invoice sections for a user who may not see them', async () => {
    serveTenant(aTenant({ id: 'tenant-42' }))
    const invoiceRequests: string[] = []
    server.use(http.get(apiUrl('/api/v1/invoices'), ({ request }) => {
      invoiceRequests.push(request.url)
      return HttpResponse.json(anInvoiceList([]))
    }))
    const owner = anOwner()
    const agent = anOwner({
      roles: ['agent'],
      abilities: { ...owner.abilities, contracts: { viewAny: false, create: false }, invoices: { viewAny: false } },
    })

    const view = await mountAt('/tenants/tenant-42', { user: agent })

    expect(view.find('h1').exists()).toBe(true)
    expect(view.findAll('h2').map((h) => h.text())).toEqual([])
    expect(invoiceRequests).toHaveLength(0)
  })

  it('sends an Invoice to the Tenant after confirmation', async () => {
    serveTenant(aTenant({ id: 'tenant-42' }))
    server.use(http.get(apiUrl('/api/v1/invoices'), () =>
      HttpResponse.json(anInvoiceList([anInvoice({ id: 'invoice-9', invoice_number: 'INV-2026-0009' })])),
    ))
    const sent: string[] = []
    server.use(http.post(apiUrl('/api/v1/invoices/:id/send'), ({ params }) => {
      sent.push(params.id as string)
      return HttpResponse.json({ data: anInvoice({ id: 'invoice-9' }), message: 'Sent' })
    }))
    const view = await mountAt('/tenants/tenant-42')

    await section(view, 'Invoices & payment history').findAll('button').find((b) => b.text() === 'Send')!.trigger('click')
    expect(confirmDialog()!.textContent).toContain('Send INV-2026-0009 to the Tenant?')
    dialogButton('Send').click()
    await settle()

    expect(sent).toEqual(['invoice-9'])
    expect(toasts(view)).toEqual(['INV-2026-0009 was sent to the Tenant'])
  })
})

describe('Deleting a Tenant', () => {
  const deletable = () => aTenant({ id: 'tenant-42', name: 'Siti Rahayu', can: { update: true, delete: true } })

  it('offers Delete only when the Tenant may be deleted', async () => {
    serveTenant(deletable(), aTenant({ id: 'tenant-7', can: { update: true, delete: false } }))

    const may = await mountAt('/tenants/tenant-42')
    expect(button(may, 'Delete')).toBeDefined()

    const mayNot = await mountAt('/tenants/tenant-7')
    expect(button(mayNot, 'Delete')).toBeUndefined()
  })

  it('asks for confirmation naming the Tenant, and cancelling changes nothing', async () => {
    serveTenant(deletable())
    const deletes = serveDelete(() => new HttpResponse(null, { status: 204 }))
    const view = await mountAt('/tenants/tenant-42')

    await button(view, 'Delete')!.trigger('click')
    expect(confirmDialog()!.textContent).toContain('Delete Siti Rahayu?')

    await dialogButton('Cancel').click()
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(deletes).toHaveLength(0)
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42')
    expect(view.find('h1').text()).toBe('Siti Rahayu')
  })

  it('returns to a refreshed list after a successful delete', async () => {
    let listed = [deletable()]
    serveList(() => listed)
    serveTenant(deletable())
    serveDelete(() => {
      listed = []
      return new HttpResponse(null, { status: 204 })
    })
    const view = await mountAt('/tenants')
    expect(view.text()).toContain('Siti Rahayu')
    await view.vm.$router.push('/tenants/tenant-42')
    await settle()

    await button(view, 'Delete')!.trigger('click')
    dialogButton('Delete').click()
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
    expect(view.find('tbody').exists()).toBe(false)
    expect(view.text()).toContain('No tenants yet')
    expect(toasts(view)).toEqual(['Siti Rahayu was deleted'])
  })

  it('returns to the list as it was opened, with its search, filter and page', async () => {
    serveList(() => [deletable()])
    serveTenant(deletable())
    serveDelete(() => new HttpResponse(null, { status: 204 }))
    const view = await mountAt('/tenants?search=siti&status=inactive')
    await view.vm.$router.push('/tenants/tenant-42')
    await settle()

    expect(view.find('a.back-link').attributes('href')).toBe('/tenants?search=siti&status=inactive')

    await button(view, 'Delete')!.trigger('click')
    dialogButton('Delete').click()
    await settle()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants?search=siti&status=inactive')
  })

  it('returns to the whole list when opened directly', async () => {
    serveTenant(deletable())

    const view = await mountAt('/tenants/tenant-42')

    expect(view.find('a.back-link').attributes('href')).toBe('/tenants')
  })

  it('sends one request when confirm is double-clicked', async () => {
    serveList(() => [])
    serveTenant(deletable())
    const deletes = serveDelete(() => new HttpResponse(null, { status: 204 }))
    const view = await mountAt('/tenants/tenant-42')

    await button(view, 'Delete')!.trigger('click')
    dialogButton('Delete').click()
    dialogButton('Delete').click()
    await settle()

    expect(deletes).toHaveLength(1)
  })

  it('explains a refused delete in a toast, and keeps the Tenant', async () => {
    serveTenant(deletable())
    serveDelete(() => HttpResponse.json({ message: 'This action is unauthorized.' }, { status: 403 }))
    const view = await mountAt('/tenants/tenant-42')

    await button(view, 'Delete')!.trigger('click')
    dialogButton('Delete').click()
    await settle()

    expect(toasts(view)).toEqual([expect.stringContaining("Siti Rahayu can't be deleted")])
    expect(toasts(view)[0]).toContain('Contract history')
    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42')
    expect(view.find('h1').text()).toBe('Siti Rahayu')
  })

  it('shows a toast when the delete fails, and keeps the Tenant', async () => {
    serveTenant(deletable())
    serveDelete(() => HttpResponse.json({ message: 'Server Error' }, { status: 500 }))
    const view = await mountAt('/tenants/tenant-42')

    await button(view, 'Delete')!.trigger('click')
    dialogButton('Delete').click()
    await settle()

    expect(toasts(view)).toEqual(["Couldn't delete Siti Rahayu. Try again."])
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42')
    expect(view.find('h1').text()).toBe('Siti Rahayu')
  })
})

describe('Switching Tenants', () => {
  it("never shows the previous Tenant's data while the next one loads", async () => {
    serveTenant(aTenant({ id: 'tenant-1', name: 'Siti Rahayu', phone: '0811111111' }))
    const view = await mountAt('/tenants/tenant-1')
    expect(view.find('h1').text()).toBe('Siti Rahayu')

    const response = deferred()
    server.use(
      http.get(apiUrl('/api/v1/tenants/tenant-2'), async () => {
        await response.promise
        return HttpResponse.json({ data: aTenant({ id: 'tenant-2', name: 'Budi Santoso', phone: '0822222222' }), message: 'Success' })
      }),
    )
    await view.vm.$router.push('/tenants/tenant-2')
    await flushPromises()
    expect(view.text()).not.toContain('Siti Rahayu')
    expect(view.text()).not.toContain('0811111111')
    expect(view.find('[aria-label="Loading"]').exists()).toBe(true)

    response.resolve()
    await settle()
    expect(view.find('h1').text()).toBe('Budi Santoso')
    expect(field(view, 'Phone')).toBe('0822222222')
  })
})

describe('Tenant record page states', () => {
  it('shows a placeholder while the Tenant loads', async () => {
    serveTenant()
    const response = deferred()
    server.use(
      http.get(apiUrl('/api/v1/tenants/tenant-42'), async () => {
        await response.promise
        return HttpResponse.json({ data: aTenant({ id: 'tenant-42', name: 'Siti Rahayu' }), message: 'Success' })
      }),
    )

    const view = await mountAt('/tenants/tenant-42', { settle: false })
    expect(view.find('[aria-label="Loading"]').exists()).toBe(true)
    expect(view.find('h1').exists()).toBe(false)

    response.resolve()
    await settle()
    expect(view.find('[aria-label="Loading"]').exists()).toBe(false)
    expect(view.find('h1').text()).toBe('Siti Rahayu')
  })

  it('shows "not found" for a Tenant that does not exist', async () => {
    serveTenant()

    const view = await mountAt('/tenants/missing')

    expect(view.text()).toContain('Tenant not found')
    expect(view.find('[role="alert"]').exists()).toBe(false)
  })

  it('shows a load error, and loads again on Try again', async () => {
    serveTenant(aTenant({ id: 'tenant-42', name: 'Siti Rahayu' }))
    server.use(
      http.get(apiUrl('/api/v1/tenants/tenant-42'), () => HttpResponse.json({ message: 'Server Error' }, { status: 500 }), { once: true }),
    )

    const view = await mountAt('/tenants/tenant-42')
    expect(view.find('[role="alert"]').text()).toContain("Couldn't load this tenant")
    expect(view.text()).not.toContain('Tenant not found')

    await view.find('[role="alert"] button').trigger('click')
    await settle()
    expect(view.find('[role="alert"]').exists()).toBe(false)
    expect(view.find('h1').text()).toBe('Siti Rahayu')
  })
})

/** The value a record page shows for the field labelled `label`. */
function field(view: View, label: string): string {
  const term = view.findAll('dt').find((dt) => dt.text() === label)
  if (!term) throw new Error(`No field labelled "${label}"`)
  return (term.element.nextElementSibling as HTMLElement).textContent!.trim()
}

/** A promise to resolve later, for holding a response back. */
function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => { resolve = done })
  return { promise, resolve }
}

type View = Awaited<ReturnType<typeof mountAt>>

/** The page's section headed `title`. */
function section(view: View, title: string) {
  const found = view.findAll('section').find((s) => s.find('h2').exists() && s.find('h2').text() === title)
  if (!found) throw new Error(`No section headed "${title}"`)
  return found
}

/** The page's button labelled `label`, if it shows one. */
function button(view: View, label: string) {
  return view.findAll('button').find((b) => b.text() === label)
}

/** The open confirmation dialog, which renders over the page at the end of the document. */
function confirmDialog(): HTMLElement | null {
  return document.querySelector('[role="alertdialog"]')
}

/** The open confirmation dialog's button labelled `label`. */
function dialogButton(label: string): HTMLButtonElement {
  const found = [...(confirmDialog()?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === label)
  if (!found) throw new Error(`No dialog button labelled "${label}"`)
  return found
}

/** The text of each toast on screen. */
function toasts(view: View): string[] {
  return view.findAll('.toast .toast__title').map((title) => title.text())
}
