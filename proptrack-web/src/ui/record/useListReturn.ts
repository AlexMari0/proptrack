import { computed } from 'vue'
import { useRouter, type RouteLocationNormalized, type RouteLocationRaw, type Router } from 'vue-router'

const previousRoutes = new WeakMap<Router, RouteLocationNormalized>()

/** Makes `router` remember the route each navigation came from, for `useListReturn`. */
export function rememberPreviousRoute(router: Router): void {
  router.afterEach((_to, from, failure) => {
    if (!failure) previousRoutes.set(router, from)
  })
}

/**
 * Where a record page returns to: the list it was opened from, with that
 * list's search, filter and page, or else the list named `listRoute`.
 * Read in the record page's setup, right after the navigation to it.
 */
export function useListReturn(listRoute: string) {
  const router = useRouter()
  const cameFrom = previousRoutes.get(router)

  return computed<RouteLocationRaw>(() => (cameFrom?.name === listRoute ? cameFrom.fullPath : { name: listRoute }))
}
