<script setup lang="ts">
/** A Tenant's initial, as the Tenant record page's header shows it. */
defineProps<{ name: string }>()
</script>

<template>
  <div class="tenant-big-avatar" aria-hidden="true">{{ name.charAt(0).toUpperCase() }}</div>
</template>

<style scoped>
.tenant-big-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: var(--g900);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  font-weight: 800;
  flex-shrink: 0;
  letter-spacing: -0.02em;
}
</style>
