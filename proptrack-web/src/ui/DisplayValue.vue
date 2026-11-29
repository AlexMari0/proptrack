<script setup lang="ts" generic="Row">
import { RenderContent } from './RenderContent'
import { BADGE_TONE_CLASS, displayText, type ValueDisplay } from './display'
import { EMPTY_VALUE } from './format'

/** One value of `row`, presented as `display` declares. */
defineProps<{ display: ValueDisplay<Row>; row: Row }>()
</script>

<template>
  <RenderContent v-if="display.type === 'custom'" :content="display.render(row)" />
  <template v-else-if="display.type === 'badge'">
    <span v-if="display.accessor(row)" :class="['badge', BADGE_TONE_CLASS[display.accessor(row)!.tone]]">{{ display.accessor(row)!.label }}</span>
    <template v-else>{{ EMPTY_VALUE }}</template>
  </template>
  <template v-else>{{ displayText(display, row) }}</template>
</template>
