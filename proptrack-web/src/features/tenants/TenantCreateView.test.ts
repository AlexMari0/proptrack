import { describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { apiUrl, server } from '@/test/server'
import { serveNoInvoices } from '@/test/tenantApi'
import { aTenant, aTenantList, anOwner } from '@/test/fixtures'
import { mountAt, settle } from '@/test/mountAt'
import type { Tenant } from '@/types/tenant'
import { button, confirmDialog, deferred, dialogButton, toasts, type View } from '@/test/view'

const SITI = {
  'Full name': 'Siti Rahayu',
  Email: 'siti@example.com',
  Phone: '081234567890',
  'KTP number': '3174012345678901',
  'Emergency contact': 'Budi Rahayu',
  'Emergency phone': '081298765432',
}

/**
 * A fake Tenants API that starts with `existing` and adds each Tenant it
 * is asked to create, answering with `respond` when given. Records the body
 * of each create request.
 */
function serveTenants(existing: Tenant[] = [], respond?: (body: Record<string, unknown>) => Response | Promise<Response>) {
  const tenants = [...existing]
  const creates: Record<string, unknown>[] = []
  serveNoInvoices()
  server.use(
    http.get(apiUrl('/api/v1/tenants'), () => HttpResponse.json(aTenantList(tenants))),
    http.get(apiUrl('/api/v1/tenants/:id'), ({ params }) => {
      const tenant = tenants.find((t) => t.id === params.id)
      return tenant ? HttpResponse.json({ data: tenant, message: 'Success' }) : HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }),
    http.post(apiUrl('/api/v1/tenants'), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      creates.push(body)
      if (respond) return respond(body)
      const created = aTenant({ ...(body as Partial<Tenant>), id: 'tenant-new', can: { update: true, delete: true } })
      tenants.unshift(created)
      return HttpResponse.json({ data: created, message: 'Created' }, { status: 201 })
    }),
  )
  return { creates }
}

describe('Opening the Tenant create page', () => {
  it('shows an empty form for a new Tenant', async () => {
    const view = await mountAt('/tenants/new')

    expect(view.find('h1').text()).toBe('Add tenant')
    for (const label of ['Full name', 'Email', 'Phone', 'KTP number', 'Emergency contact', 'Emergency phone']) {
      expect(input(view, label).element.value).toBe('')
    }
    expect(button(view, 'Create tenant')?.attributes('type')).toBe('submit')
    expect(button(view, 'Reset')).toBeDefined()
  })

  it('shows the no-access state without the ability to create Tenants', async () => {
    const owner = anOwner()
    const user = anOwner({ abilities: { ...owner.abilities, tenants: { viewAny: true, create: false } } })

    const view = await mountAt('/tenants/new', { user })

    expect(view.text()).toContain("You don't have access to Tenants")
    expect(view.find('input').exists()).toBe(false)
  })
})

describe('Validating a new Tenant', () => {
  it('shows each field error next to its field, and does not create', async () => {
    const { creates } = serveTenants()
    const view = await mountAt('/tenants/new')

    await fill(view, { ...SITI, 'Full name': ' ', Email: 'siti@', 'KTP number': '31740123' })
    await submit(view)

    expect(creates).toHaveLength(0)
    expect(errorOf(view, 'Full name')).toBe('Full name is required.')
    expect(errorOf(view, 'Email')).toBe('Enter a valid email address.')
    expect(errorOf(view, 'KTP number')).toBe('KTP number must be exactly 16 digits.')
    expect(errorOf(view, 'Phone')).toBeNull()
    expect(input(view, 'Full name').attributes('aria-invalid')).toBe('true')
  })

  it('requires every field of an untouched form', async () => {
    const { creates } = serveTenants()
    const view = await mountAt('/tenants/new')

    await submit(view)

    expect(creates).toHaveLength(0)
    expect(errorOf(view, 'Emergency phone')).toBe('Emergency phone is required.')
  })

  it("shows the API's field errors on their fields with one toast, and keeps the input", async () => {
    serveTenants([], () =>
      HttpResponse.json(
        { message: 'The email has already been taken.', errors: { email: ['The email has already been taken.'] } },
        { status: 422 },
      ),
    )
    const view = await mountAt('/tenants/new')

    await fill(view, SITI)
    await submit(view)

    expect(errorOf(view, 'Email')).toBe('The email has already been taken.')
    expect(errorOf(view, 'Full name')).toBeNull()
    expect(toasts(view)).toEqual(['Check the form: some fields need changing.'])
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/new')
    expect(input(view, 'Email').element.value).toBe('siti@example.com')
  })
})

describe('Creating a Tenant', () => {
  it('sends one create request with the trimmed fields when Create is pressed twice', async () => {
    const { creates } = serveTenants()
    const view = await mountAt('/tenants/new')

    await fill(view, { ...SITI, 'Full name': '  Siti Rahayu ' })
    await view.get('form').trigger('submit')
    await view.get('form').trigger('submit')
    await settle()

    expect(creates).toEqual([
      {
        name: 'Siti Rahayu',
        email: 'siti@example.com',
        phone: '081234567890',
        id_card_number: '3174012345678901',
        emergency_contact_name: 'Budi Rahayu',
        emergency_contact_phone: '081298765432',
      },
    ])
  })

  it('disables Create while the request is pending', async () => {
    const held = deferred()
    serveTenants([], async () => {
      await held.promise
      return HttpResponse.json({ message: 'Server Error' }, { status: 500 })
    })
    const view = await mountAt('/tenants/new')
    await fill(view, SITI)

    await view.get('form').trigger('submit')
    await flushPromises()
    expect(button(view, 'Create tenant')!.attributes('disabled')).toBeDefined()

    held.resolve()
    await settle()
    expect(button(view, 'Create tenant')!.attributes('disabled')).toBeUndefined()
  })

  it('keeps the input after a failed create, and shows a toast', async () => {
    serveTenants([], () => HttpResponse.json({ message: 'Server Error' }, { status: 500 }))
    const view = await mountAt('/tenants/new')

    await fill(view, SITI)
    await submit(view)

    expect(toasts(view)).toEqual(["Couldn't create the tenant. Try again."])
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/new')
    for (const [label, value] of Object.entries(SITI)) expect(input(view, label).element.value).toBe(value)
    expect(view.find('.alert').exists()).toBe(false)
  })

  it('opens the new Tenant, without asking, and the list shows it', async () => {
    serveTenants([aTenant({ name: 'Budi Santoso' })])
    const view = await mountAt('/tenants')
    expect(view.text()).not.toContain('Siti Rahayu')

    await link(view, 'Add tenant')!.trigger('click')
    await settle()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/new')
    await fill(view, SITI)
    await submit(view)

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-new')
    expect(view.find('h1').text()).toBe('Siti Rahayu')
    expect(toasts(view)).toEqual(['Siti Rahayu was added'])

    await view.get('a.back-link').trigger('click')
    await settle()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
    const rows = view.findAll('tbody tr').map((row) => row.text())
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain('Siti Rahayu')
  })
})

describe('Resetting a new Tenant', () => {
  it('returns the form to its defaults and clears its errors', async () => {
    serveTenants()
    const view = await mountAt('/tenants/new')
    await fill(view, { ...SITI, Email: 'siti@' })
    await submit(view)
    expect(errorOf(view, 'Email')).not.toBeNull()

    await button(view, 'Reset')!.trigger('click')

    for (const label of Object.keys(SITI)) expect(input(view, label).element.value).toBe('')
    expect(errorOf(view, 'Email')).toBeNull()
  })

  it('leaves a reset form without asking', async () => {
    serveTenants()
    const view = await mountAt('/tenants/new')
    await fill(view, SITI)

    await button(view, 'Reset')!.trigger('click')
    await view.get('a.back-link').trigger('click')
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
  })
})

describe('Leaving a new Tenant', () => {
  it('never asks when nothing was typed', async () => {
    serveTenants()
    const view = await mountAt('/tenants/new')

    await link(view, 'Cancel')!.trigger('click')
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
  })

  it('asks before leaving typed input, and cancelling keeps it', async () => {
    serveTenants()
    const view = await mountAt('/tenants/new')
    await input(view, 'Full name').setValue('Siti')

    await link(view, 'Cancel')!.trigger('click')
    await settle()
    expect(confirmDialog()!.textContent).toContain('Discard unsaved changes?')
    dialogButton('Keep editing').click()
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/new')
    expect(input(view, 'Full name').element.value).toBe('Siti')
  })

  it('leaves typed input once the user confirms', async () => {
    const { creates } = serveTenants()
    const view = await mountAt('/tenants/new')
    await input(view, 'Full name').setValue('Siti')

    await view.get('a.back-link').trigger('click')
    await settle()
    dialogButton('Discard').click()
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
    expect(creates).toHaveLength(0)
  })

  it('asks the browser to warn before closing or reloading the tab only with typed input', async () => {
    serveTenants()
    const view = await mountAt('/tenants/new')
    expect(unloadIsHeld()).toBe(false)

    await input(view, 'Full name').setValue('Siti')
    expect(unloadIsHeld()).toBe(true)

    await input(view, 'Full name').setValue('')
    expect(unloadIsHeld()).toBe(false)
  })
})

describe('A create response arriving late', () => {
  /** A fake API that holds each create until `release`, then creates the Tenant. */
  function serveHeldCreate() {
    const held = deferred()
    serveTenants([], async (body) => {
      await held.promise
      return HttpResponse.json({ data: aTenant({ ...(body as Partial<Tenant>), id: 'tenant-new' }), message: 'Created' }, { status: 201 })
    })
    return { release: held.resolve }
  }

  it('after Reset, neither clears the new draft nor opens the Tenant', async () => {
    const { release } = serveHeldCreate()
    const view = await mountAt('/tenants/new')
    await fill(view, SITI)
    await view.get('form').trigger('submit')
    await flushPromises()

    await button(view, 'Reset')!.trigger('click')
    await input(view, 'Full name').setValue('Budi Santoso')
    release()
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/new')
    expect(input(view, 'Full name').element.value).toBe('Budi Santoso')
    expect(toasts(view)).toEqual([])
  })

  it('after the page was left, does not open the Tenant', async () => {
    const { release } = serveHeldCreate()
    const view = await mountAt('/tenants/new')
    await fill(view, SITI)
    await view.get('form').trigger('submit')
    await flushPromises()

    await view.get('a.back-link').trigger('click')
    await flushPromises()
    dialogButton('Discard').click()
    await vi.waitFor(() => expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants'))
    release()
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
    expect(toasts(view)).toEqual([])
  })
})

/** Types `values` into the editors they are keyed by label. */
async function fill(view: View, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) await input(view, label).setValue(value)
}

/**
 * Submits the create form with its Create button, and waits for the page to
 * settle. The view is mounted outside the document, where jsdom does not
 * submit a form on a click, so the form is submitted directly.
 */
async function submit(view: View) {
  const createButton = button(view, 'Create tenant')
  expect(createButton?.attributes('type')).toBe('submit')
  const form = view.get('form')
  expect(form.element.contains(createButton!.element)).toBe(true)
  await form.trigger('submit')
  await settle()
}

/** The error text read out with the editor labelled `label`, or null when it has none. */
function errorOf(view: View, label: string): string | null {
  const describedBy = input(view, label).attributes('aria-describedby')
  if (!describedBy) return null
  return view.get(`#${describedBy}`).text()
}

/** The page's link labelled `label`, if it shows one. */
function link(view: View, label: string) {
  return view.findAll('a').find((a) => a.text().trim() === label)
}

/** Whether the page asks the browser to warn before it unloads. */
function unloadIsHeld(): boolean {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

/** The editor labelled `label`. */
function input(view: View, label: string) {
  const found = view.findAll('label').find((l) => l.text().replace('*', '').trim() === label)
  if (!found) throw new Error(`No editor labelled "${label}"`)
  return view.get<HTMLInputElement>(`#${found.attributes('for')}`)
}
