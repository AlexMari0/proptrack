<script setup lang="ts">
/** A Tenant's name with its initial, as the Tenants list shows it. */
defineProps<{ name: string }>()
</script>

<template>
  <div class="tenant-name">
    <span class="tenant-avatar" aria-hidden="true">{{ name.charAt(0).toUpperCase() }}</span>
    <span class="tenant-name__text">{{ name }}</span>
  </div>
</template>

<style scoped>
.tenant-name { display: flex; align-items: center; gap: 10px; }
.tenant-name__text { font-weight: 500; color: var(--g900); }
.tenant-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--g900);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  font-weight: 700;
  flex-shrink: 0;
}
</style>
