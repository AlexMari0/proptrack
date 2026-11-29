<script setup lang="ts">
import type { VNodeChild } from 'vue'
import { BADGE_TONE_CLASS, type Badge } from '../display'
import { RenderContent } from '../RenderContent'
import type { PageActionSpec } from './recordSpec'

/** A create or record page's header: its identity on one side, its actions on the other. */
defineProps<{
  title: string
  subtitle?: string | null
  identifier?: string | null
  badges?: Badge[]
  media?: VNodeChild
  actions: PageActionSpec[]
}>()

const ACTION_CLASS: Record<PageActionSpec['intent'], string> = {
  primary: 'btn-primary',
  neutral: 'btn-ghost',
  destructive: 'btn-danger',
}
</script>

<template>
  <div class="page-header">
    <div class="record-identity">
      <RenderContent v-if="media" :content="media" />
      <div>
        <div class="record-title-row">
          <h1 class="page-title">{{ title }}</h1>
          <span
            v-for="badge in badges ?? []"
            :key="badge.label"
            :class="['badge', BADGE_TONE_CLASS[badge.tone]]"
          >{{ badge.label }}</span>
        </div>
        <p v-if="subtitle" class="page-subtitle">{{ subtitle }}</p>
        <p v-if="identifier" class="record-identifier">{{ identifier }}</p>
      </div>
    </div>
    <div v-if="actions.length > 0" class="record-actions">
      <template v-for="action in actions" :key="action.id">
        <RouterLink
          v-if="action.kind === 'link'"
          :to="action.to"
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
</template>

<style scoped>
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
</style>
