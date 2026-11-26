import { defineComponent, h } from 'vue'
import { RouterView, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { createAppRouter } from '@/router'
import { anOwner, type UserFixture } from './fixtures'
import { apiUrl, server, waitForNetworkIdle } from './server'

interface MountAtOptions {
  /** The signed-in user, served by the fake `/auth/me`. Defaults to an Owner. */
  user?: UserFixture
}

/**
 * Mounts the view the app's router renders at `url`, with a fresh Pinia and a
 * signed-in user. The session is restored the way a page load restores it: a
 * stored token, then the router's guard asking the API who it belongs to.
 * Resolves once the view's requests have settled. The app shell (sidebar,
 * topbar) is not mounted. When the app adopts Vue Query (ADR 0002), install
 * its real plugin here too.
 */
export async function mountAt(url: string, { user = anOwner() }: MountAtOptions = {}) {
  localStorage.setItem('token', 'test-token')
  server.use(http.get(apiUrl('/api/v1/auth/me'), () => HttpResponse.json({ data: user, message: 'OK' })))

  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())

  await router.push(url)
  await router.isReady()

  const Host = defineComponent({ render: () => h(RouterView) })
  const wrapper = mount(Host, { global: { plugins: [pinia, router] } })
  await waitForNetworkIdle()
  await flushPromises()
  return wrapper
}
