<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

/**
 * A list's search box. Applies the search shortly after typing stops, or at
 * once on Enter, and follows `value` when the URL changes it.
 */
const props = defineProps<{ value: string; label: string; placeholder: string }>()
const emit = defineEmits<{ search: [value: string] }>()

const DEBOUNCE_MS = 400
const input = ref(props.value)
let timer: ReturnType<typeof setTimeout> | undefined

watch(() => props.value, (value) => { input.value = value })

function apply() {
  clearTimeout(timer)
  if (input.value.trim() !== props.value) emit('search', input.value)
}

function onInput() {
  clearTimeout(timer)
  timer = setTimeout(apply, DEBOUNCE_MS)
}

function clear() {
  input.value = ''
  apply()
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <form class="filter-bar" role="search" @submit.prevent="apply">
    <div class="search-field">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
      <input v-model="input" type="search" :placeholder="placeholder" :aria-label="label" @input="onInput" />
    </div>
    <button v-if="input" type="button" class="btn-ghost" @click="clear">Clear</button>
  </form>
</template>
