import type { VNodeChild } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import type { Badge, ValueDisplay } from '../display'
import type { FieldDefinitions, FieldErrors } from '../fields/fields'

/**
 * A record spec declares what an existing record's page shows, in render
 * order: its header (title, subtitle, identifier, badges, actions, main
 * fields), then its sections. `DetailPage` renders it.
 *
 * In `edit` mode, fields declared with an `editor` edit the page's draft
 * (`PageForm`) in place, and a `submit` action saves it.
 */
export interface RecordSpec<Rec, Draft = never> {
  id: string
  mode: 'view' | 'edit'
  header: {
    title: (record: Rec) => string
    subtitle?: (record: Rec) => string | null | undefined
    /** Shown beside the title, such as an initial or a photo. */
    media?: (record: Rec) => VNodeChild
    /** A short code that identifies the record, shown in monospace. */
    identifier?: (record: Rec) => string | null | undefined
    badges?: (record: Rec) => Badge[]
    actions: RecordActionSpec<Rec>[]
    fields: RecordFieldSpec<Rec, Draft>[]
  }
  sections: RecordSectionSpec<Rec>[]
}

/** A field shown as a value of the record. */
export type RecordValueSpec<Rec> = { id: string; label: string } & ValueDisplay<Rec>

/** A header field: a value of the record, or, in edit mode, an editor of the draft. */
export type RecordFieldSpec<Rec, Draft = never> = RecordValueSpec<Rec> | { id: string; editor: FieldEditorSpec<Draft> }

/** An editor for one field of the draft. Its label and rules come from the field's definition. */
export interface FieldEditorSpec<Draft> {
  field: keyof Draft & string
  type: 'text' | 'email' | 'tel'
  variant?: 'mono'
  placeholder?: string
}

/** The draft a create or edit page edits, with its field definitions and errors. */
export interface PageForm<Draft> {
  definitions: FieldDefinitions<Draft>
  draft: Draft
  errors: FieldErrors<Draft>
  set: <Key extends keyof Draft>(field: Key, value: Draft[Key]) => void
  submit: () => void
}

/**
 * An action on a page's header. A link opens another page, in place of this
 * one when `replace`; a button runs `onClick`; a submit button submits the
 * page's form. Buttons are disabled while `isPending`.
 */
export type PageActionSpec = {
  id: string
  label: string
  intent: 'primary' | 'neutral' | 'destructive'
} & (
  | { kind: 'link'; to: RouteLocationRaw; replace?: boolean }
  | { kind: 'button'; onClick: () => void; isPending?: boolean }
  | { kind: 'submit'; isPending?: boolean }
)

/** An action on the record: a page action, shown where it applies to the record. */
export type RecordActionSpec<Rec> = {
  id: string
  label: string
  intent: PageActionSpec['intent']
  /** Whether the action applies to this record, for example `record.can.delete`. */
  visible: (record: Rec) => boolean
} & (
  | { kind: 'link'; to: (record: Rec) => RouteLocationRaw; replace?: boolean }
  | { kind: 'button'; onClick: () => void; isPending?: boolean }
  | { kind: 'submit'; isPending?: boolean }
)

/**
 * A titled part of the page. It shows `fields`, custom `content`, or both;
 * custom content is the escape hatch for rich parts such as an Invoice list.
 * A section that is not `visible` is absent.
 */
export interface RecordSectionSpec<Rec> {
  id: string
  title: string
  description?: string
  fields?: RecordValueSpec<Rec>[]
  content?: (record: Rec) => VNodeChild
  visible?: (record: Rec) => boolean
}
