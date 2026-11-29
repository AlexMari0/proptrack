import type { App } from 'vue'
import { QueryClient, VueQueryPlugin, type QueryClientConfig } from '@tanstack/vue-query'
import { isAxiosError } from 'axios'
import { useAuthStore } from '@/stores/auth'

/**
 * Retries a failed load up to three times, but never a refused or missing
 * one (4xx): a 404 shows "not found" at once instead of after retries.
 */
function retryServerErrors(failureCount: number, error: unknown): boolean {
  const status = isAxiosError(error) ? error.response?.status : undefined
  if (status !== undefined && status >= 400 && status < 500) return false
  return failureCount < 3
}

/** The query client holding the app's list and record data (ADR 0002). */
export function createAppQueryClient(config: QueryClientConfig = {}): QueryClient {
  return new QueryClient({
    ...config,
    defaultOptions: {
      ...config.defaultOptions,
      queries: { refetchOnWindowFocus: false, retry: retryServerErrors, ...config.defaultOptions?.queries },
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
