import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useToasts } from '../toast/toasts'
import { useMutationRunner } from './useMutationRunner'

/** A write whose response the test settles by hand. */
function heldWrite<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const execute = vi.fn(() => new Promise<T>((done, fail) => { resolve = done; reject = fail }))
  return { execute, resolve: (value: T) => resolve(value), reject: (error: unknown) => reject(error) }
}

/** Runs `setup` in an effect scope, as a component's setup would. */
function inScope<T>(setup: () => T) {
  const scope = effectScope()
  const result = scope.run(setup)!
  return { result, stop: () => scope.stop() }
}

describe('useMutationRunner', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('sends one request when run twice while the first is pending', async () => {
    const { result: runner } = inScope(() => useMutationRunner())
    const write = heldWrite<string>()
    const onSuccess = vi.fn()

    const first = runner.run({ execute: write.execute, onSuccess, failure: 'Could not save' })
    const second = runner.run({ execute: write.execute, onSuccess, failure: 'Could not save' })
    expect(runner.isPending.value).toBe(true)

    write.resolve('saved')
    await Promise.all([first, second])

    expect(write.execute).toHaveBeenCalledTimes(1)
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(onSuccess).toHaveBeenCalledWith('saved')
    expect(runner.isPending.value).toBe(false)
  })

  it('runs again once the previous run has finished', async () => {
    const { result: runner } = inScope(() => useMutationRunner())
    const execute = vi.fn(async () => 'ok')

    await runner.run({ execute, failure: 'Could not save' })
    await runner.run({ execute, failure: 'Could not save' })

    expect(execute).toHaveBeenCalledTimes(2)
  })

  it('shows the success toast after a successful run', async () => {
    const { result: runner } = inScope(() => useMutationRunner())

    await runner.run({ execute: async () => 'ok', success: 'Tenant deleted', failure: 'Could not delete' })

    expect(useToasts().toasts).toEqual([expect.objectContaining({ tone: 'success', title: 'Tenant deleted' })])
  })

  it('shows the failure toast, without succeeding, when the write fails', async () => {
    const { result: runner } = inScope(() => useMutationRunner())
    const onSuccess = vi.fn()
    const error = new Error('Server Error')

    await runner.run({
      execute: async () => { throw error },
      onSuccess,
      success: 'Tenant deleted',
      failure: (failed) => (failed === error ? 'Could not delete Siti' : 'wrong error'),
    })

    expect(onSuccess).not.toHaveBeenCalled()
    expect(useToasts().toasts).toEqual([expect.objectContaining({ tone: 'error', title: 'Could not delete Siti' })])
    expect(runner.isPending.value).toBe(false)
  })

  it('ignores a response that arrives after it was reset, and may run again at once', async () => {
    const { result: runner } = inScope(() => useMutationRunner())
    const stale = heldWrite<string>()
    const onStaleSuccess = vi.fn()

    const staleRun = runner.run({ execute: stale.execute, onSuccess: onStaleSuccess, success: 'Saved', failure: 'Failed' })
    runner.reset()
    expect(runner.isPending.value).toBe(false)

    const fresh = heldWrite<string>()
    const freshRun = runner.run({ execute: fresh.execute, failure: 'Failed' })
    expect(fresh.execute).toHaveBeenCalledTimes(1)

    stale.resolve('old record')
    await staleRun
    expect(onStaleSuccess).not.toHaveBeenCalled()
    expect(useToasts().toasts).toEqual([])
    expect(runner.isPending.value).toBe(true)

    fresh.resolve('new record')
    await freshRun
    expect(runner.isPending.value).toBe(false)
  })

  it('ignores a failure that arrives after it was reset', async () => {
    const { result: runner } = inScope(() => useMutationRunner())
    const stale = heldWrite<string>()

    const staleRun = runner.run({ execute: stale.execute, failure: 'Failed' })
    runner.reset()
    stale.reject(new Error('Server Error'))
    await staleRun

    expect(useToasts().toasts).toEqual([])
  })

  it('ignores a response that arrives after its view was closed', async () => {
    const { result: runner, stop } = inScope(() => useMutationRunner())
    const write = heldWrite<string>()
    const onSuccess = vi.fn()

    const run = runner.run({ execute: write.execute, onSuccess, success: 'Saved', failure: 'Failed' })
    stop()
    write.resolve('saved')
    await run

    expect(onSuccess).not.toHaveBeenCalled()
    expect(useToasts().toasts).toEqual([])
  })
})
