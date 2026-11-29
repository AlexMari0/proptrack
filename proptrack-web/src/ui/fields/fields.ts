/**
 * A field's label and the text rules it is held to, declared once per
 * resource. The same definition drives its editor (label, `maxlength`, error
 * text) and submit validation (`validateFields`).
 */
export interface FieldDefinition {
  label: string
  required?: boolean
  maxLength?: number
  format?: { type: 'email' } | { type: 'digits'; length: number }
}

/** The definitions of the fields of `Draft`. */
export type FieldDefinitions<Draft> = { [Key in keyof Draft]: FieldDefinition }

/** An error message for each field that has one. */
export type FieldErrors<Draft> = Partial<Record<keyof Draft, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Checks `draft` against the rules of the `selected` fields, and returns
 * the first error of each field that breaks one. Text is checked as typed,
 * without its surrounding spaces. A flow selects its own fields, so fields
 * it does not write are not checked.
 */
export function validateFields<Draft>(selected: Partial<FieldDefinitions<Draft>>, draft: Draft): FieldErrors<Draft> {
  const errors: FieldErrors<Draft> = {}
  for (const field of Object.keys(selected) as (keyof Draft)[]) {
    const error = fieldError(selected[field]!, draft[field])
    if (error) errors[field] = error
  }
  return errors
}

function fieldError({ label, required, maxLength, format }: FieldDefinition, value: unknown): string | undefined {
  const text = typeof value === 'string' ? value.trim() : value
  if (text === '' || text == null) return required ? `${label} is required.` : undefined
  if (typeof text !== 'string') return undefined
  if (maxLength !== undefined && text.length > maxLength) return `${label} must be at most ${maxLength} characters.`
  if (format?.type === 'email' && !EMAIL.test(text)) return 'Enter a valid email address.'
  if (format?.type === 'digits' && !new RegExp(`^\\d{${format.length}}$`).test(text)) {
    return `${label} must be exactly ${format.length} digits.`
  }
  return undefined
}
