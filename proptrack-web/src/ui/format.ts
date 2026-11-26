/** Shared display formats: Rupiah amounts and dates in Indonesian format. */

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const integer = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const EMPTY_VALUE = '—'

export function formatNumber(value: number, format: 'integer' | 'decimal' | 'currency'): string {
  if (format === 'currency') return rupiah.format(value)
  return (format === 'integer' ? integer : decimal).format(value)
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('id-ID')
}
