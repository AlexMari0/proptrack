import type { VNodeChild } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import type { Badge, ValueDisplay } from '../display'

/**
 * A record spec declares what an existing record's page shows, in render
 * order: its header (title, subtitle, identifier, badges, actions, main
 * fields), then its sections. `DetailPage` renders it.
 */
export interface RecordSpec<Rec> {
  id: string
  mode: 'view'
  header: {
    title: (record: Rec) => string
    subtitle?: (record: Rec) => string | null | undefined
    /** Shown beside the title, such as an initial or a photo. */
    media?: (record: Rec) => VNodeChild
    /** A short code that identifies the record, shown in monospace. */
    identifier?: (record: Rec) => string | null | undefined
    badges?: (record: Rec) => Badge[]
    actions: RecordActionSpec<Rec>[]
    fields: RecordFieldSpec<Rec>[]
  }
  sections: RecordSectionSpec<Rec>[]
}

export type RecordFieldSpec<Rec> = { id: string; label: string } & ValueDisplay<Rec>

/**
 * An action on the record. A link opens another page; a button runs
 * `onClick`, and is disabled while `isPending`.
 */
export type RecordActionSpec<Rec> = {
  id: string
  label: string
  intent: 'neutral' | 'destructive'
  /** Whether the action applies to this record, for example `record.can.delete`. */
  visible: (record: Rec) => boolean
} & ({ kind: 'link'; to: (record: Rec) => RouteLocationRaw } | { kind: 'button'; onClick: () => void; isPending?: boolean })

/**
 * A titled part of the page. It shows `fields`, custom `content`, or both;
 * custom content is the escape hatch for rich parts such as an Invoice list.
 * A section that is not `visible` is absent.
 */
export interface RecordSectionSpec<Rec> {
  id: string
  title: string
  description?: string
  fields?: RecordFieldSpec<Rec>[]
  content?: (record: Rec) => VNodeChild
  visible?: (record: Rec) => boolean
}
