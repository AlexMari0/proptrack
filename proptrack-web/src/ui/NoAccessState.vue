<script setup lang="ts">
/** Shown in place of a screen the user's abilities do not allow. */
defineProps<{ title: string }>()
</script>

<template>
  <div class="page-content">
    <div class="empty-state" role="status">
      <svg class="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
      <p class="empty-state__title">You don't have access to {{ title }}</p>
      <p class="empty-state__text">Ask an Admin if you think you should.</p>
      <RouterLink to="/dashboard" class="btn-ghost" style="margin-top:4px">Back to dashboard</RouterLink>
    </div>
  </div>
</template>
