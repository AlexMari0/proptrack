import { defineComponent, h } from 'vue'
import { RouterView, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { createAppRouter } from '@/router'
import { appQuery, createAppQueryClient } from '@/plugins/vueQuery'
import ToastHost from '@/ui/toast/ToastHost.vue'
import { anOwner, type UserFixture } from './fixtures'
import { apiUrl, server, waitForNetworkIdle } from './server'

interface MountAtOptions {
  /** The signed-in user, served by the fake `/auth/me`. Defaults to an Owner. */
  user?: UserFixture
  /**
   * Whether to wait for the view's requests to settle before resolving.
   * Pass false to see the view while a request is still pending.
   */
  settle?: boolean
}

/**
 * Mounts the view the app's router renders at `url`, with a fresh Pinia and a
 * signed-in user. The session is restored the way a page load restores it: a
 * stored token, then the router's guard asking the API who it belongs to.
 * Resolves once the view's requests have settled, unless `settle` is false.
 * The app shell (sidebar, topbar) is not mounted; its toast host is. Vue Query is the app's own
 * plugin on a fresh client, without retries so a failed load shows at once.
 */
export async function mountAt(url: string, { user = anOwner(), settle: wait = true }: MountAtOptions = {}) {
  localStorage.setItem('token', 'test-token')
  server.use(http.get(apiUrl('/api/v1/auth/me'), () => HttpResponse.json({ data: user, message: 'OK' })))

  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())

  await router.push(url)
  await router.isReady()

  const Host = defineComponent({ render: () => [h(RouterView), h(ToastHost)] })
  const queryClient = createAppQueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = mount(Host, { global: { plugins: [pinia, router, [appQuery, queryClient]] } })
  if (wait) await settle()
  else await flushPromises()
  return wrapper
}

/** Resolves once the app's requests have settled and the DOM has updated. */
export async function settle(): Promise<void> {
  await flushPromises()
  await waitForNetworkIdle()
  await flushPromises()
}
