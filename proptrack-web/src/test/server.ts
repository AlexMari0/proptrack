import { setupServer } from 'msw/node'
import api from '@/plugins/axios'

/**
 * The fake API every web test runs against. Tests add handlers with
 * `server.use(...)`; they are reset after each test.
 */
export const server = setupServer()

/** An absolute API URL, on the base URL of the app's own HTTP client. */
export function apiUrl(path: string): string {
  return new URL(path, api.defaults.baseURL).toString()
}

const inFlight = new Set<string>()
server.events.on('request:start', ({ requestId }) => { inFlight.add(requestId) })
server.events.on('request:end', ({ requestId }) => { inFlight.delete(requestId) })

const QUIET_MS = 20
const TIMEOUT_MS = 2000

/**
 * Resolves once no request has been in flight for a short quiet period.
 * jsdom dispatches a request a few ticks after the app sends it, so "nothing
 * in flight right now" is not enough: the network must stay quiet.
 */
export async function waitForNetworkIdle(): Promise<void> {
  const deadline = Date.now() + TIMEOUT_MS
  let quietSince = Date.now()
  while (Date.now() - quietSince < QUIET_MS) {
    if (Date.now() > deadline) {
      throw new Error(`The network did not go idle within ${TIMEOUT_MS}ms`)
    }
    await new Promise((resolve) => setTimeout(resolve, 5))
    if (inFlight.size > 0) quietSince = Date.now()
  }
}
