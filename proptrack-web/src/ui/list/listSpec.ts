import type { VNodeChild } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

/**
 * A list spec declares what a resource list shows: its columns, filters,
 * search and row actions. `DataTable` and the list controls render it.
 */
export interface ListSpec<Row> {
  /** The resource's plural name, as in "Showing 3 of 9 tenants". */
  resource: string
  columns: ListColumn<Row>[]
  search?: { label: string; placeholder: string }
  filters: ListFilterSpec[]
  actions: ListActionSpec<Row>[]
  getId: (row: Row) => string
  empty: {
    /** Nothing exists yet. */
    none: EmptyText
    /** Nothing matches the search or filters. */
    noMatch: EmptyText
  }
}

export interface EmptyText {
  title: string
  text: string
}

export type BadgeTone = 'positive' | 'negative' | 'warning' | 'neutral'

export interface Badge {
  label: string
  tone: BadgeTone
}

interface ColumnBase {
  id: string
  label: string
  /** A CSS width for the column, such as `25%`. */
  width?: string
}

export type ListColumn<Row> = ColumnBase &
  (
    | { type: 'text'; accessor: (row: Row) => string | null | undefined; variant?: 'strong' | 'muted' | 'mono' }
    | {
        type: 'number'
        format: 'integer' | 'decimal' | 'currency'
        accessor: (row: Row) => number | null | undefined
      }
    | { type: 'date'; accessor: (row: Row) => string | null | undefined }
    | { type: 'badge'; accessor: (row: Row) => Badge | null }
    | { type: 'custom'; render: (row: Row) => VNodeChild }
  )

/** A filter kept in the URL under `id`. The option with value `''` means no filter. */
export interface ListFilterSpec {
  id: string
  label: string
  options: { label: string; value: string }[]
}

export interface ListActionSpec<Row> {
  kind: 'view' | 'edit'
  /** Whether the user's permissions allow the action at all. */
  allowed: boolean
  /** Whether the action applies to this row, for example `row.can.update`. */
  visible?: (row: Row) => boolean
  to: (row: Row) => RouteLocationRaw
}
