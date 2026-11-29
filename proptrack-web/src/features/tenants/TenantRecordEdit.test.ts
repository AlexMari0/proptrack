import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { apiUrl, server } from '@/test/server'
import { serveNoInvoices, serveTenant } from '@/test/tenantApi'
import { aTenant, aTenantList } from '@/test/fixtures'
import { mountAt, settle } from '@/test/mountAt'
import type { Tenant } from '@/types/tenant'
import { button, confirmDialog, dialogButton, field, toasts, type View } from '@/test/view'

/** Answers Tenant updates with `respond`, recording the body of each. */
function serveUpdate(respond: (body: Record<string, unknown>) => Response) {
  const updates: Record<string, unknown>[] = []
  server.use(
    http.put(apiUrl('/api/v1/tenants/:id'), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      updates.push(body)
      return respond(body)
    }),
  )
  return updates
}

/**
 * A fake Tenants API holding one saved Tenant: its record, the list of it,
 * and updates that save to it. Records the body of each update.
 */
function serveSavedTenant(initial: Tenant) {
  let saved = initial
  serveNoInvoices()
  server.use(
    http.get(apiUrl('/api/v1/tenants'), () => HttpResponse.json(aTenantList([saved]))),
    http.get(apiUrl('/api/v1/tenants/:id'), () => HttpResponse.json({ data: saved, message: 'Success' })),
  )
  const updates = serveUpdate((body) => {
    saved = { ...saved, ...body }
    return HttpResponse.json({ data: saved, message: 'Updated' })
  })
  return { updates }
}

const siti = (overrides: Partial<Tenant> = {}) =>
  aTenant({
    id: 'tenant-42',
    name: 'Siti Rahayu',
    email: 'siti@example.com',
    phone: '081234567890',
    id_card_number: '3174012345678901',
    emergency_contact_name: 'Budi Rahayu',
    emergency_contact_phone: '081298765432',
    can: { update: true, delete: true },
    ...overrides,
  })

describe('Opening a Tenant in edit mode', () => {
  it('opens /edit with editors holding the saved values', async () => {
    serveTenant(siti())

    const view = await mountAt('/tenants/tenant-42/edit')

    expect(input(view, 'Full name').element.value).toBe('Siti Rahayu')
    expect(input(view, 'Email').element.value).toBe('siti@example.com')
    expect(input(view, 'Phone').element.value).toBe('081234567890')
    expect(input(view, 'KTP number').element.value).toBe('3174012345678901')
    expect(input(view, 'Emergency contact').element.value).toBe('Budi Rahayu')
    expect(input(view, 'Emergency phone').element.value).toBe('081298765432')
  })

  it('offers Edit only when the Tenant may be updated', async () => {
    serveTenant(siti(), aTenant({ id: 'tenant-7', can: { update: false, delete: false } }))

    const may = await mountAt('/tenants/tenant-42')
    expect(link(may, 'Edit')).toBeDefined()

    const mayNot = await mountAt('/tenants/tenant-7')
    expect(link(mayNot, 'Edit')).toBeUndefined()
  })

  it('switches the page into edit mode in place on Edit', async () => {
    serveTenant(siti())
    const view = await mountAt('/tenants/tenant-42')
    expect(view.find('input').exists()).toBe(false)

    await link(view, 'Edit')!.trigger('click')
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42/edit')
    expect(view.find('h1').text()).toBe('Siti Rahayu')
    expect(input(view, 'Full name').element.value).toBe('Siti Rahayu')
    expect(button(view, 'Save')).toBeDefined()
    expect(button(view, 'Delete')).toBeUndefined()
  })

  it('shows the Tenant without editors when /edit is opened for a Tenant that may not be updated', async () => {
    serveTenant(siti({ can: { update: false, delete: false } }))

    const view = await mountAt('/tenants/tenant-42/edit')

    expect(view.find('h1').text()).toBe('Siti Rahayu')
    expect(view.find('input').exists()).toBe(false)
    expect(button(view, 'Save')).toBeUndefined()
  })
})

describe('Validating a Tenant edit', () => {
  it('shows each field error next to its field, and does not save', async () => {
    serveTenant(siti())
    const updates = serveUpdate(() => HttpResponse.json({ message: 'unexpected' }, { status: 500 }))
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Full name').setValue('  ')
    await input(view, 'Email').setValue('siti@')
    await input(view, 'KTP number').setValue('31740123456789')
    await save(view)

    expect(updates).toHaveLength(0)
    expect(errorOf(view, 'Full name')).toBe('Full name is required.')
    expect(errorOf(view, 'Email')).toBe('Enter a valid email address.')
    expect(errorOf(view, 'KTP number')).toBe('KTP number must be exactly 16 digits.')
    expect(errorOf(view, 'Phone')).toBeNull()
    expect(input(view, 'Full name').attributes('aria-invalid')).toBe('true')
    expect(input(view, 'Phone').attributes('aria-invalid')).toBeUndefined()
  })

  it("clears a field's error once the field is edited", async () => {
    serveTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')
    await input(view, 'Full name').setValue('')
    await input(view, 'Email').setValue('siti@')
    await save(view)

    await input(view, 'Full name').setValue('Siti')

    expect(errorOf(view, 'Full name')).toBeNull()
    expect(errorOf(view, 'Email')).toBe('Enter a valid email address.')
  })

  it('holds each field to its length from the field definitions', async () => {
    serveTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    expect(input(view, 'KTP number').attributes('maxlength')).toBe('16')
    expect(input(view, 'KTP number').attributes('inputmode')).toBe('numeric')
    expect(input(view, 'Phone').attributes('maxlength')).toBe('20')
    expect(input(view, 'Email').attributes('type')).toBe('email')
  })
})

describe('Saving a Tenant edit', () => {
  it('sends one update with only the editable fields, then shows the saved Tenant', async () => {
    const { updates } = serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Full name').setValue('  Siti Nurhaliza ')
    await input(view, 'Phone').setValue('0899999999')
    await save(view)

    expect(updates).toEqual([
      {
        name: 'Siti Nurhaliza',
        email: 'siti@example.com',
        phone: '0899999999',
        id_card_number: '3174012345678901',
        emergency_contact_name: 'Budi Rahayu',
        emergency_contact_phone: '081298765432',
      },
    ])
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42')
    expect(view.find('input').exists()).toBe(false)
    expect(view.find('h1').text()).toBe('Siti Nurhaliza')
    expect(field(view, 'Phone')).toBe('0899999999')
    expect(toasts(view)).toEqual(['Siti Nurhaliza was saved'])
  })

  it('refreshes the list it was opened from', async () => {
    serveSavedTenant(siti())
    const view = await mountAt('/tenants')
    expect(view.text()).toContain('Siti Rahayu')
    await view.vm.$router.push('/tenants/tenant-42/edit')
    await settle()

    await input(view, 'Full name').setValue('Siti Nurhaliza')
    await save(view)
    await view.get('a.back-link').trigger('click')
    await settle()

    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
    expect(view.text()).toContain('Siti Nurhaliza')
    expect(view.text()).not.toContain('Siti Rahayu')
  })

  it('sends one update when Save is pressed twice', async () => {
    const { updates } = serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await view.get('form').trigger('submit')
    await view.get('form').trigger('submit')
    await settle()

    expect(updates).toHaveLength(1)
  })

  it("shows the API's field errors on their fields with one toast, and keeps the draft", async () => {
    serveTenant(siti())
    serveUpdate(() =>
      HttpResponse.json(
        { message: 'The email has already been taken.', errors: { email: ['The email has already been taken.'] } },
        { status: 422 },
      ),
    )
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Email').setValue('budi@example.com')
    await save(view)

    expect(errorOf(view, 'Email')).toBe('The email has already been taken.')
    expect(errorOf(view, 'Full name')).toBeNull()
    expect(toasts(view)).toEqual(['Check the form: some fields need changing.'])
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42/edit')
    expect(input(view, 'Email').element.value).toBe('budi@example.com')
  })

  it("shows the failure toast when the API refuses only fields the page doesn't show", async () => {
    serveTenant(siti())
    serveUpdate(() =>
      HttpResponse.json({ message: 'The given data was invalid.', errors: { owner_id: ['The owner is invalid.'] } }, { status: 422 }),
    )
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await save(view)

    expect(toasts(view)).toEqual(["Couldn't save Siti Rahayu. Try again."])
    expect(input(view, 'Phone').element.value).toBe('0899999999')
  })

  it('keeps edit mode and the draft after a failed save, and shows a toast', async () => {
    serveTenant(siti())
    serveUpdate(() => HttpResponse.json({ message: 'Server Error' }, { status: 500 }))
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await save(view)

    expect(toasts(view)).toEqual(["Couldn't save Siti Rahayu. Try again."])
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42/edit')
    expect(input(view, 'Phone').element.value).toBe('0899999999')
    expect(button(view, 'Save')!.attributes('disabled')).toBeUndefined()
  })
})

describe('Discarding a Tenant edit', () => {
  it('restores the saved values and leaves edit mode, without asking', async () => {
    const { updates } = serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await button(view, 'Discard changes')!.trigger('click')
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42')
    expect(field(view, 'Phone')).toBe('081234567890')
    expect(updates).toHaveLength(0)

    await link(view, 'Edit')!.trigger('click')
    await settle()
    expect(input(view, 'Phone').element.value).toBe('081234567890')
  })
})

describe('Leaving a Tenant edit', () => {
  it('never asks when nothing was changed', async () => {
    serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await view.get('a.back-link').trigger('click')
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
  })

  it('never asks after a value was changed and changed back', async () => {
    serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await input(view, 'Phone').setValue('081234567890')
    await view.get('a.back-link').trigger('click')
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
  })

  it('asks before leaving a change, and cancelling keeps the draft', async () => {
    serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await view.get('a.back-link').trigger('click')
    await settle()

    expect(confirmDialog()!.textContent).toContain('Discard unsaved changes?')
    dialogButton('Keep editing').click()
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-42/edit')
    expect(input(view, 'Phone').element.value).toBe('0899999999')
  })

  it('leaves a change once the user confirms', async () => {
    const { updates } = serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    await view.get('a.back-link').trigger('click')
    await settle()
    dialogButton('Discard').click()
    await settle()

    expect(confirmDialog()).toBeNull()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants')
    expect(updates).toHaveLength(0)
  })

  it('asks before switching to another Tenant with a change', async () => {
    serveTenant(siti(), aTenant({ id: 'tenant-7', name: 'Budi Santoso' }))
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    void view.vm.$router.push('/tenants/tenant-7')
    await settle()
    expect(confirmDialog()!.textContent).toContain('Discard unsaved changes?')

    dialogButton('Discard').click()
    await settle()
    expect(view.vm.$router.currentRoute.value.fullPath).toBe('/tenants/tenant-7')
    expect(view.find('h1').text()).toBe('Budi Santoso')
    expect(view.find('input').exists()).toBe(false)
  })

  it("never shows the previous Tenant's draft on switching to edit another", async () => {
    serveTenant(siti(), aTenant({ id: 'tenant-7', name: 'Budi Santoso', phone: '0822222222', can: { update: true, delete: false } }))
    const view = await mountAt('/tenants/tenant-42/edit')

    await input(view, 'Phone').setValue('0899999999')
    void view.vm.$router.push('/tenants/tenant-7/edit')
    await settle()
    dialogButton('Discard').click()
    await settle()

    expect(input(view, 'Full name').element.value).toBe('Budi Santoso')
    expect(input(view, 'Phone').element.value).toBe('0822222222')
  })

  it('asks the browser to warn before closing or reloading the tab only with a change', async () => {
    serveSavedTenant(siti())
    const view = await mountAt('/tenants/tenant-42/edit')
    expect(unloadIsHeld()).toBe(false)

    await input(view, 'Phone').setValue('0899999999')
    expect(unloadIsHeld()).toBe(true)

    await input(view, 'Phone').setValue('081234567890')
    expect(unloadIsHeld()).toBe(false)
  })
})

/** Whether the page asks the browser to warn before it unloads. */
function unloadIsHeld(): boolean {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

/**
 * Submits the edit form with its Save button, and waits for the page to
 * settle. The view is mounted outside the document, where jsdom does not
 * submit a form on a click, so the form is submitted directly.
 */
async function save(view: View) {
  const saveButton = button(view, 'Save')
  expect(saveButton?.attributes('type')).toBe('submit')
  const form = view.get('form')
  expect(form.element.contains(saveButton!.element)).toBe(true)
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
  return view.findAll('a').find((a) => a.text() === label)
}

/** The editor labelled `label`. */
function input(view: View, label: string) {
  const found = view.findAll('label').find((l) => l.text().replace('*', '').trim() === label)
  if (!found) throw new Error(`No editor labelled "${label}"`)
  return view.get<HTMLInputElement>(`#${found.attributes('for')}`)
}
