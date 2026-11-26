import { computed } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import type { ListFilterSpec } from './listSpec'

/**
 * A list's search, filters and page, read from and written to the URL query
 * string, so back, refresh and shared links restore the same view. Changing
 * the search or a filter returns to the first page.
 */
export function useListUrlState(filters: ListFilterSpec[]) {
  const route = useRoute()
  const router = useRouter()

  const read = (key: string): string => {
    const value = route.query[key]
    return typeof value === 'string' ? value : ''
  }

  const search = computed(() => read('search'))
  const filterValues = computed(() =>
    Object.fromEntries(
      filters.map((filter) => {
        const value = read(filter.id)
        return [filter.id, filter.options.some((option) => option.value === value) ? value : '']
      }),
    ) as Record<string, string>,
  )
  const page = computed(() => Math.max(1, Number.parseInt(read('page'), 10) || 1))
  const isFiltered = computed(
    () => search.value !== '' || Object.values(filterValues.value).some((value) => value !== ''),
  )

  function update(changes: Record<string, string | number>) {
    const query: LocationQueryRaw = { ...route.query, ...changes }
    for (const [key, value] of Object.entries(query)) {
      if (value === '' || (key === 'page' && value === 1)) delete query[key]
    }
    return router.push({ query })
  }

  return {
    search,
    filters: filterValues,
    page,
    isFiltered,
    setSearch: (value: string) => update({ search: value.trim(), page: 1 }),
    setFilter: (id: string, value: string) => update({ [id]: value, page: 1 }),
    setPage: (value: number) => update({ page: value }),
  }
}
