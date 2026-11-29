import type { RouteLocationRaw } from 'vue-router'
import type { ValueDisplay } from '../display'

export type { Badge, BadgeTone } from '../display'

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

interface ColumnBase {
  id: string
  label: string
  /** A CSS width for the column, such as `25%`. */
  width?: string
}

export type ListColumn<Row> = ColumnBase & ValueDisplay<Row>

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
