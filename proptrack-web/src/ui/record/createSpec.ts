import type { FieldEditorSpec, PageActionSpec } from './recordSpec'

/**
 * A create spec declares what the page for a new record shows, in render
 * order: its header (title, subtitle, and actions such as submit, reset and
 * cancel), then its sections of editors over the page's draft (`PageForm`).
 * `DetailPage` renders it.
 */
export interface CreateSpec<Draft> {
  id: string
  mode: 'create'
  header: {
    title: string
    subtitle?: string
    actions: PageActionSpec[]
  }
  sections: CreateSectionSpec<Draft>[]
}

/** A titled group of editors on a create page. */
export interface CreateSectionSpec<Draft> {
  id: string
  title: string
  description?: string
  fields: FieldEditorSpec<Draft>[]
}
