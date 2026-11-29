<script setup lang="ts">
import ConfirmDialog from '../ConfirmDialog.vue'
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard'

/** Asks, for `guard`, whether to leave unsaved changes. */
defineProps<{ guard: UnsavedChangesGuard }>()
</script>

<template>
  <ConfirmDialog
    :open="guard.isAsking.value"
    intent="caution"
    title="Discard unsaved changes?"
    message="You have changes that aren't saved. Leaving now discards them."
    confirm-label="Discard"
    cancel-label="Keep editing"
    @confirm="guard.leave()"
    @cancel="guard.stay()"
  />
</template>
