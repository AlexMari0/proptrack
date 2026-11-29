import { afterAll, afterEach, beforeAll } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'
import { server, waitForNetworkIdle } from './server'

// A request no handler answers fails the test: tests never reach a live API.
// Recorded synchronously, so a request sent just before the test ends counts.
const unhandled: Promise<string>[] = []

beforeAll(() => {
  server.listen({
    onUnhandledFrame({ frame, defaults }) {
      unhandled.push(frame.getUnhandledMessage())
      defaults.error()
    },
  })
})

enableAutoUnmount(afterEach)

afterEach(async () => {
  await waitForNetworkIdle()
  server.resetHandlers()
  localStorage.clear()
  if (unhandled.length > 0) {
    const messages = await Promise.all(unhandled.splice(0))
    throw new Error(`The test sent requests no handler answers:\n\n${messages.join('\n\n')}`)
  }
})

afterAll(() => server.close())
