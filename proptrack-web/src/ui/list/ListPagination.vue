<script setup lang="ts">
/** Previous and next page controls, shown when there is more than one page. */
defineProps<{ page: number; lastPage: number }>()
const emit = defineEmits<{ change: [page: number] }>()
</script>

<template>
  <nav v-if="lastPage > 1" class="pagination" style="margin-top: 20px;" aria-label="Pagination">
    <button type="button" class="pagination__btn" aria-label="Previous page" :disabled="page <= 1" @click="emit('change', page - 1)">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
    </button>
    <span class="pagination__info">Page {{ page }} of {{ lastPage }}</span>
    <button type="button" class="pagination__btn" aria-label="Next page" :disabled="page >= lastPage" @click="emit('change', page + 1)">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
    </button>
  </nav>
</template>
