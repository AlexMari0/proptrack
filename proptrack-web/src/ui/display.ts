import type { VNodeChild } from 'vue'
import { EMPTY_VALUE, formatDate, formatNumber } from './format'

/**
 * How one value of a record is presented, shared by list columns and record
 * fields so a value reads the same on a list and on its record page.
 */

export type BadgeTone = 'positive' | 'negative' | 'warning' | 'neutral'

export interface Badge {
  label: string
  tone: BadgeTone
}

export const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  positive: 'badge--green',
  negative: 'badge--red',
  warning: 'badge--amber',
  neutral: 'badge--gray',
}

export type ValueDisplay<Row> =
  | { type: 'text'; accessor: (row: Row) => string | null | undefined; variant?: 'strong' | 'muted' | 'mono' }
  | {
      type: 'number'
      format: 'integer' | 'decimal' | 'currency'
      accessor: (row: Row) => number | null | undefined
    }
  | { type: 'date'; accessor: (row: Row) => string | null | undefined }
  | { type: 'badge'; accessor: (row: Row) => Badge | null }
  | { type: 'custom'; render: (row: Row) => VNodeChild }

/** The text of a text, number or date value, or the shared placeholder when it is empty. */
export function displayText<Row>(display: ValueDisplay<Row>, row: Row): string {
  switch (display.type) {
    case 'text': return display.accessor(row) || EMPTY_VALUE
    case 'number': {
      const value = display.accessor(row)
      return value == null ? EMPTY_VALUE : formatNumber(value, display.format)
    }
    case 'date': {
      const value = display.accessor(row)
      return value ? formatDate(value) : EMPTY_VALUE
    }
    default: return ''
  }
}
