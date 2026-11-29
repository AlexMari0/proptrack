import { describe, expect, it } from 'vitest'
import { useDraft } from './useDraft'

describe('useDraft', () => {
  it('has no draft, and no change, before it starts', () => {
    const { draft, isChanged } = useDraft<{ name: string }>()

    expect(draft.value).toBeUndefined()
    expect(isChanged.value).toBe(false)
  })

  it('is unchanged when it starts, and changed once a value differs', () => {
    const { draft, isChanged, start } = useDraft<{ name: string }>()
    start({ name: 'Siti' })
    expect(isChanged.value).toBe(false)

    draft.value!.name = 'Budi'

    expect(isChanged.value).toBe(true)
  })

  it('is unchanged after a value is changed and changed back', () => {
    const { draft, isChanged, start } = useDraft<{ name: string; phone: string }>()
    start({ name: 'Siti', phone: '0811' })

    draft.value!.name = 'Budi'
    draft.value!.name = 'Siti'

    expect(isChanged.value).toBe(false)
  })

  it('counts an emptied value as a change', () => {
    const { draft, isChanged, start } = useDraft<{ description: string | null }>()
    start({ description: 'Near the station' })

    draft.value!.description = ''

    expect(isChanged.value).toBe(true)
  })

  it('compares lists and nested values by their contents', () => {
    const { draft, isChanged, start } = useDraft<{ facilities: string[]; location: { lat: number } }>()
    start({ facilities: ['wifi', 'parking'], location: { lat: -6.2 } })

    draft.value!.facilities = ['wifi', 'parking']
    draft.value!.location = { lat: -6.2 }
    expect(isChanged.value).toBe(false)

    draft.value!.facilities.push('laundry')
    expect(isChanged.value).toBe(true)

    draft.value!.facilities.pop()
    draft.value!.location.lat = -6.3
    expect(isChanged.value).toBe(true)
  })

  it('restores the starting values, and is unchanged again', () => {
    const { draft, isChanged, start, restore } = useDraft<{ facilities: string[] }>()
    start({ facilities: ['wifi'] })
    draft.value!.facilities.push('parking')

    restore()

    expect(draft.value).toEqual({ facilities: ['wifi'] })
    expect(isChanged.value).toBe(false)
  })

  it('never changes the values it started from', () => {
    const saved = { facilities: ['wifi'] }
    const { draft, start, restore } = useDraft<{ facilities: string[] }>()
    start(saved)

    draft.value!.facilities.push('parking')
    restore()
    draft.value!.facilities.push('laundry')

    expect(saved).toEqual({ facilities: ['wifi'] })
  })

  it('measures change from new starting values once started again, as after a save', () => {
    const { draft, isChanged, start } = useDraft<{ name: string }>()
    start({ name: 'Siti' })
    draft.value!.name = 'Budi'

    start({ name: 'Budi' })

    expect(isChanged.value).toBe(false)
  })

  it('has no change once cleared', () => {
    const { draft, isChanged, start, clear } = useDraft<{ name: string }>()
    start({ name: 'Siti' })
    draft.value!.name = 'Budi'

    clear()

    expect(draft.value).toBeUndefined()
    expect(isChanged.value).toBe(false)
  })
})
