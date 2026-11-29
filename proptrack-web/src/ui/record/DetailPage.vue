<script setup lang="ts" generic="Rec, Draft">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import DisplayValue from '../DisplayValue.vue'
import FieldEditor from '../fields/FieldEditor.vue'
import { RenderContent } from '../RenderContent'
import type { CreateSpec } from './createSpec'
import PageHeader from './PageHeader.vue'
import type { FieldEditorSpec, PageActionSpec, PageForm, RecordActionSpec, RecordFieldSpec, RecordSpec } from './recordSpec'

/**
 * Renders a create spec, or a record spec for `record`.
 *
 * In create mode the page is a form over `form`'s draft, submitted by the
 * spec's submit action. For a record, there are distinct loading,
 * load-error and not-found states while there is no record to show; in edit
 * mode the header and main fields are a form over `form`'s draft.
 */
const props = defineProps<{
  spec: RecordSpec<Rec, Draft> | CreateSpec<Draft>
  record?: Rec
  /** The draft being created or edited; required in create and edit modes. */
  form?: PageForm<Draft>
  isLoading?: boolean
  isError?: boolean
  isNotFound?: boolean
  /** The record's kind in lower case, as in "Couldn't load this tenant". */
  noun: string
  back: { label: string; to: RouteLocationRaw }
}>()

const emit = defineEmits<{ retry: [] }>()

const nounTitle = computed(() => props.noun.charAt(0).toUpperCase() + props.noun.slice(1))

function visibleActions(spec: RecordSpec<Rec, Draft>, record: Rec): PageActionSpec[] {
  return spec.header.actions.filter((action) => action.visible(record)).map((action) => pageAction(action, record))
}

function pageAction(action: RecordActionSpec<Rec>, record: Rec): PageActionSpec {
  const { id, label, intent } = action
  switch (action.kind) {
    case 'link': return { id, label, intent, kind: 'link', to: action.to(record), replace: action.replace }
    case 'button': return { id, label, intent, kind: 'button', onClick: action.onClick, isPending: action.isPending }
    case 'submit': return { id, label, intent, kind: 'submit', isPending: action.isPending }
  }
}

function visibleSections(spec: RecordSpec<Rec, Draft>, record: Rec) {
  return spec.sections.filter((section) => section.visible?.(record) ?? true)
}

const editForm = computed(() => (props.spec.mode === 'edit' ? props.form : undefined))

function setField(form: PageForm<Draft>, editor: FieldEditorSpec<Draft>, value: string) {
  form.set(editor.field, value as Draft[typeof editor.field])
}

function fieldClass(field: RecordFieldSpec<Rec, Draft>): string | undefined {
  return 'type' in field && field.type === 'text' && field.variant ? `field--${field.variant}` : undefined
}
</script>

<template>
  <div class="page-content">
    <RouterLink :to="back.to" class="back-link">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
      {{ back.label }}
    </RouterLink>

    <form
      v-if="spec.mode === 'create'"
      novalidate
      :aria-label="spec.header.title"
      @submit.prevent="form?.submit()"
    >
      <PageHeader :title="spec.header.title" :subtitle="spec.header.subtitle" :actions="spec.header.actions" />

      <section
        v-for="section in spec.sections"
        :key="section.id"
        class="card record-section"
        :aria-labelledby="`${spec.id}-${section.id}`"
      >
        <h2 :id="`${spec.id}-${section.id}`" class="section-label">{{ section.title }}</h2>
        <p v-if="section.description" class="record-section__description">{{ section.description }}</p>
        <div v-if="form" class="info-grid">
          <FieldEditor
            v-for="editor in section.fields"
            :key="editor.field"
            :definition="form.definitions[editor.field]"
            :type="editor.type"
            :variant="editor.variant"
            :placeholder="editor.placeholder"
            :model-value="String(form.draft[editor.field] ?? '')"
            :error="form.errors[editor.field]"
            @update:model-value="setField(form, editor, $event)"
          />
        </div>
      </section>
    </form>

    <div v-else-if="isLoading" aria-busy="true" aria-label="Loading">
      <div class="shimmer" style="height:80px;border-radius:14px;margin-bottom:20px" />
      <div class="sk-grid">
        <div v-for="i in 5" :key="i" class="shimmer" style="height:72px;border-radius:12px" />
      </div>
    </div>

    <div v-else-if="isNotFound" class="empty-state" role="status">
      <svg class="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
      <p class="empty-state__title">{{ nounTitle }} not found</p>
      <p class="empty-state__text">It may have been deleted, or the link is wrong.</p>
      <RouterLink :to="back.to" class="btn-ghost" style="margin-top:4px">{{ back.label }}</RouterLink>
    </div>

    <div v-else-if="isError || record === undefined" class="alert alert--error" role="alert">
      Couldn't load this {{ noun }}.
      <button type="button" class="btn-ghost" @click="emit('retry')">Try again</button>
    </div>

    <div v-else>
      <component
        :is="editForm ? 'form' : 'div'"
        :novalidate="editForm ? true : undefined"
        :aria-label="editForm ? `Edit ${spec.header.title(record)}` : undefined"
        @submit.prevent="editForm?.submit()"
      >
        <PageHeader
          :title="spec.header.title(record)"
          :subtitle="spec.header.subtitle?.(record)"
          :identifier="spec.header.identifier?.(record)"
          :badges="spec.header.badges?.(record)"
          :media="spec.header.media?.(record)"
          :actions="visibleActions(spec, record)"
        />

        <section v-if="editForm && spec.header.fields.length > 0" class="card record-section">
          <div class="info-grid">
            <template v-for="field in spec.header.fields" :key="field.id">
              <FieldEditor
                v-if="'editor' in field"
                :definition="editForm.definitions[field.editor.field]"
                :type="field.editor.type"
                :variant="field.editor.variant"
                :placeholder="field.editor.placeholder"
                :model-value="String(editForm.draft[field.editor.field] ?? '')"
                :error="editForm.errors[field.editor.field]"
                @update:model-value="setField(editForm, field.editor, $event)"
              />
              <dl v-else class="info-item">
                <dt class="info-item__label">{{ field.label }}</dt>
                <dd :class="['info-item__value', fieldClass(field)]"><DisplayValue :display="field" :row="record" /></dd>
              </dl>
            </template>
          </div>
        </section>

        <section v-else-if="spec.header.fields.length > 0" class="card record-section">
          <dl class="info-grid">
            <template v-for="field in spec.header.fields" :key="field.id">
              <div v-if="!('editor' in field)" class="info-item">
                <dt class="info-item__label">{{ field.label }}</dt>
                <dd :class="['info-item__value', fieldClass(field)]"><DisplayValue :display="field" :row="record" /></dd>
              </div>
            </template>
          </dl>
        </section>
      </component>

      <section
        v-for="section in visibleSections(spec, record)"
        :key="section.id"
        class="card record-section"
        :aria-labelledby="`${spec.id}-${section.id}`"
      >
        <h2 :id="`${spec.id}-${section.id}`" class="section-label">{{ section.title }}</h2>
        <p v-if="section.description" class="record-section__description">{{ section.description }}</p>
        <dl v-if="section.fields?.length" class="info-grid">
          <div v-for="field in section.fields" :key="field.id" class="info-item">
            <dt class="info-item__label">{{ field.label }}</dt>
            <dd :class="['info-item__value', fieldClass(field)]"><DisplayValue :display="field" :row="record" /></dd>
          </div>
        </dl>
        <RenderContent v-if="section.content" :content="section.content(record)" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.sk-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.record-section { margin-bottom: 20px; }
.record-section:last-child { margin-bottom: 0; }
.record-section__description { margin: 4px 0 0; font-size: 0.8rem; color: var(--g500); }

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 14px;
  margin: 12px 0 0;
}
.record-section > .info-grid:first-child { margin-top: 0; }
.info-item { display: flex; flex-direction: column; gap: 3px; margin: 0; }
.info-item__label {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--g400);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.info-item__value { margin: 0; font-size: 0.875rem; font-weight: 500; color: var(--g700); }
.field--mono { font-family: monospace; letter-spacing: 0.05em; }
.field--muted { color: var(--g500); }
.field--strong { color: var(--g900); }
</style>
