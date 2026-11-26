<script setup lang="ts" generic="Row">
import { computed, type FunctionalComponent, type VNodeChild } from 'vue'
import { useRouter } from 'vue-router'
import type { ListActionSpec, ListColumn, ListSpec } from './listSpec'
import { EMPTY_VALUE, formatDate, formatNumber } from '../format'

/**
 * Renders a list spec's rows: columns in spec order, row actions the user may
 * take, and the loading, load-error and empty states.
 */
const props = defineProps<{
  spec: ListSpec<Row>
  rows: Row[]
  /** Rows across every page, for the footer count. */
  total?: number
  isLoading: boolean
  isError: boolean
  /** Whether a search or filter is applied, to tell "none yet" from "no match". */
  isFiltered: boolean
}>()

const emit = defineEmits<{ retry: [] }>()

defineSlots<{
  /** Shown in the "none yet" empty state, for example an Add button. */
  'empty-action'?: () => unknown
}>()

const router = useRouter()

/** Renders a custom column's content. */
const CustomCell: FunctionalComponent<{ content: VNodeChild }> = (cell) => cell.content

const TONE_CLASS = { positive: 'badge--green', negative: 'badge--red', warning: 'badge--amber', neutral: 'badge--gray' }
const ACTION_LABEL = { view: 'View', edit: 'Edit' }

function rowActions(row: Row): ListActionSpec<Row>[] {
  return props.spec.actions.filter((action) => action.allowed && (action.visible?.(row) ?? true))
}

const showActions = computed(() => props.rows.some((row) => rowActions(row).length > 0))

function openRow(row: Row) {
  const view = rowActions(row).find((action) => action.kind === 'view')
  if (view) router.push(view.to(row))
}

function cellText(column: ListColumn<Row>, row: Row): string {
  switch (column.type) {
    case 'text': return column.accessor(row) || EMPTY_VALUE
    case 'number': {
      const value = column.accessor(row)
      return value == null ? EMPTY_VALUE : formatNumber(value, column.format)
    }
    case 'date': {
      const value = column.accessor(row)
      return value ? formatDate(value) : EMPTY_VALUE
    }
    default: return ''
  }
}
</script>

<template>
  <div v-if="isLoading && rows.length === 0" class="card" style="padding:0;overflow:hidden" aria-busy="true" aria-label="Loading">
    <div v-for="i in 6" :key="i" class="shimmer" style="height:56px;border-radius:0;margin-bottom:1px" />
  </div>

  <div v-else-if="isError" class="alert alert--error" role="alert">
    Couldn't load the {{ spec.resource }}.
    <button type="button" class="btn-ghost" @click="emit('retry')">Try again</button>
  </div>

  <div v-else-if="rows.length === 0" class="empty-state">
    <svg class="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
    <template v-if="isFiltered">
      <p class="empty-state__title">{{ spec.empty.noMatch.title }}</p>
      <p class="empty-state__text">{{ spec.empty.noMatch.text }}</p>
    </template>
    <template v-else>
      <p class="empty-state__title">{{ spec.empty.none.title }}</p>
      <p class="empty-state__text">{{ spec.empty.none.text }}</p>
      <slot name="empty-action" />
    </template>
  </div>

  <div v-else class="card" style="padding:0;overflow:hidden">
    <table class="data-table">
      <thead>
        <tr>
          <th v-for="column in spec.columns" :key="column.id" :style="column.width ? { width: column.width } : undefined">
            {{ column.label }}
          </th>
          <th v-if="showActions" class="actions-cell"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="spec.getId(row)"
          :class="{ 'row--link': rowActions(row).some((a) => a.kind === 'view') }"
          @click="openRow(row)"
        >
          <td v-for="column in spec.columns" :key="column.id" :class="column.type === 'text' && column.variant ? `cell--${column.variant}` : `cell--${column.type}`">
            <CustomCell v-if="column.type === 'custom'" :content="column.render(row)" />
            <template v-else-if="column.type === 'badge'">
              <span v-if="column.accessor(row)" :class="['badge', TONE_CLASS[column.accessor(row)!.tone]]">{{ column.accessor(row)!.label }}</span>
              <template v-else>{{ EMPTY_VALUE }}</template>
            </template>
            <template v-else>{{ cellText(column, row) }}</template>
          </td>
          <td v-if="showActions" class="actions-cell">
            <div class="row-actions">
              <RouterLink
                v-for="action in rowActions(row)"
                :key="action.kind"
                :to="action.to(row)"
                class="row-btn"
                :aria-label="ACTION_LABEL[action.kind]"
                :title="ACTION_LABEL[action.kind]"
                @click.stop
              >
                <svg v-if="action.kind === 'view'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </RouterLink>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="table-footer">
      <span>Showing {{ rows.length }} of {{ total ?? rows.length }} {{ spec.resource }}</span>
    </div>
  </div>
</template>

<style scoped>
.row--link { cursor: pointer; }
.row--link td { transition: background 0.15s ease, color 0.15s ease; }
.row--link:hover td { background: var(--g50); }
.row--link:hover .row-btn { color: var(--g900); }

.cell--strong { font-weight: 500; color: var(--g900); }
.cell--muted { color: var(--g500); }
.cell--mono { font-family: monospace; font-size: 0.8rem; color: var(--g500); white-space: nowrap; }
.cell--date { color: var(--g400); font-size: 0.78rem; }

.actions-cell { width: 2%; white-space: nowrap; }
.row-actions { display: flex; gap: 4px; justify-content: flex-end; }

.row-btn {
  width: 28px;
  height: 28px;
  color: var(--g400);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: color 0.15s ease, background 0.15s ease, transform 0.15s ease;
}
.row-btn:hover, .row-btn:focus-visible { color: var(--g900); background: var(--g100); }
.row-btn svg { width: 16px; height: 16px; }

.table-footer {
  padding: 14px 20px;
  background: var(--g25, #fafafa);
  border-top: 1px solid var(--g100);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.76rem;
  color: var(--g400);
  font-weight: 500;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
