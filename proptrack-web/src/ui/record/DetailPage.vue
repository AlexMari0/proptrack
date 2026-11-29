<script setup lang="ts" generic="Rec, Draft">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { BADGE_TONE_CLASS } from '../display'
import DisplayValue from '../DisplayValue.vue'
import FieldEditor from '../fields/FieldEditor.vue'
import { RenderContent } from '../RenderContent'
import type { RecordActionSpec, RecordFieldSpec, RecordForm, RecordSpec } from './recordSpec'

/**
 * Renders a record spec for `record`, with distinct loading, load-error and
 * not-found states while there is no record to show. In edit mode the
 * header and main fields are a form over `form`'s draft, submitted by the
 * spec's submit action.
 */
const props = defineProps<{
  spec: RecordSpec<Rec, Draft>
  record: Rec | undefined
  /** The draft being edited; required in edit mode. */
  form?: RecordForm<Draft>
  isLoading: boolean
  isError: boolean
  isNotFound: boolean
  /** The record's kind in lower case, as in "Couldn't load this tenant". */
  noun: string
  back: { label: string; to: RouteLocationRaw }
}>()

const emit = defineEmits<{ retry: [] }>()

const nounTitle = computed(() => props.noun.charAt(0).toUpperCase() + props.noun.slice(1))

function visibleActions(record: Rec) {
  return props.spec.header.actions.filter((action) => action.visible(record))
}

function visibleSections(record: Rec) {
  return props.spec.sections.filter((section) => section.visible?.(record) ?? true)
}

const editForm = computed(() => (props.spec.mode === 'edit' ? props.form : undefined))

function fieldClass(field: RecordFieldSpec<Rec, Draft>): string | undefined {
  return 'type' in field && field.type === 'text' && field.variant ? `field--${field.variant}` : undefined
}

const ACTION_CLASS: Record<RecordActionSpec<Rec>['intent'], string> = {
  primary: 'btn-primary',
  neutral: 'btn-ghost',
  destructive: 'btn-danger',
}
</script>

<template>
  <div class="page-content">
    <RouterLink :to="back.to" class="back-link">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
      {{ back.label }}
    </RouterLink>

    <div v-if="isLoading" aria-busy="true" aria-label="Loading">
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

    <div v-else-if="isError || !record" class="alert alert--error" role="alert">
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
        <div class="page-header">
          <div class="record-identity">
            <RenderContent v-if="spec.header.media" :content="spec.header.media(record)" />
            <div>
              <div class="record-title-row">
                <h1 class="page-title">{{ spec.header.title(record) }}</h1>
                <span
                  v-for="badge in spec.header.badges?.(record) ?? []"
                  :key="badge.label"
                  :class="['badge', BADGE_TONE_CLASS[badge.tone]]"
                >{{ badge.label }}</span>
              </div>
              <p v-if="spec.header.subtitle?.(record)" class="page-subtitle">{{ spec.header.subtitle(record) }}</p>
              <p v-if="spec.header.identifier?.(record)" class="record-identifier">{{ spec.header.identifier(record) }}</p>
            </div>
          </div>
          <div v-if="visibleActions(record).length > 0" class="record-actions">
            <template v-for="action in visibleActions(record)" :key="action.id">
              <RouterLink
                v-if="action.kind === 'link'"
                :to="action.to(record)"
                :replace="action.replace"
                :class="ACTION_CLASS[action.intent]"
              >{{ action.label }}</RouterLink>
              <button
                v-else-if="action.kind === 'submit'"
                type="submit"
                :class="ACTION_CLASS[action.intent]"
                :disabled="action.isPending"
              >{{ action.label }}</button>
              <button
                v-else
                type="button"
                :class="ACTION_CLASS[action.intent]"
                :disabled="action.isPending"
                @click="action.onClick"
              >{{ action.label }}</button>
            </template>
          </div>
        </div>

        <section v-if="editForm && spec.header.fields.length > 0" class="card record-section">
          <div class="info-grid">
            <template v-for="field in spec.header.fields" :key="field.id">
              <FieldEditor
                v-if="'editor' in field"
                :definition="editForm.definitions[field.editor.field]"
                :type="field.editor.type"
                :variant="field.editor.variant"
                :model-value="String(editForm.draft[field.editor.field] ?? '')"
                :error="editForm.errors[field.editor.field]"
                @update:model-value="editForm.set(field.editor.field, $event as Draft[typeof field.editor.field])"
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
        v-for="section in visibleSections(record)"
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

.record-identity { display: flex; align-items: center; gap: 16px; }
.record-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.record-identifier {
  margin: 4px 0 0;
  font-family: monospace;
  font-size: 0.78rem;
  letter-spacing: 0.05em;
  color: var(--g400);
}
.record-actions { display: flex; flex-wrap: wrap; gap: 10px; }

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
