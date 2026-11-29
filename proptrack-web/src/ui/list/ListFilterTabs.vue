<script setup lang="ts">
import type { ListFilterSpec } from './listSpec'

/** A list filter shown as tabs, one per option. */
defineProps<{ filter: ListFilterSpec; value: string }>()
const emit = defineEmits<{ change: [value: string] }>()
</script>

<template>
  <div class="tab-bar" role="group" :aria-label="filter.label">
    <button
      v-for="option in filter.options"
      :key="option.value"
      type="button"
      :class="['tab', { 'tab--active': value === option.value }]"
      :aria-pressed="value === option.value"
      @click="emit('change', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
