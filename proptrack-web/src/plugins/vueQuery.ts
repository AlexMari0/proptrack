import type { App } from 'vue'
import { QueryClient, VueQueryPlugin, type QueryClientConfig } from '@tanstack/vue-query'
import { useAuthStore } from '@/stores/auth'

/** The query client holding the app's list and record data (ADR 0002). */
export function createAppQueryClient(config: QueryClientConfig = {}): QueryClient {
  return new QueryClient({
    ...config,
    defaultOptions: {
      ...config.defaultOptions,
      queries: { refetchOnWindowFocus: false, ...config.defaultOptions?.queries },
    },
  })
}

/**
 * Installs Vue Query with `queryClient`, and clears its cache whenever the
 * session ends, so one account never sees another's cached data. Install
 * after Pinia.
 */
export const appQuery = {
  install(app: App, queryClient: QueryClient) {
    app.use(VueQueryPlugin, { queryClient })
    app.runWithContext(() => useAuthStore()).$onAction(({ name, after }) => {
      if (name === 'logoutState') after(() => queryClient.clear())
    })
  },
}
