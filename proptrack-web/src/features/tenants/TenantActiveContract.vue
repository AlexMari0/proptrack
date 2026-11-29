<script setup lang="ts">
import type { ActiveContract } from '@/types/tenant'
import { formatDate, formatNumber } from '@/ui/format'

/** The Tenant's active Contract, or a note that there is none. */
defineProps<{ contract: ActiveContract | null }>()
</script>

<template>
  <div v-if="contract" class="contract-summary">
    <div class="contract-row">
      <span class="contract-row__label">Property</span>
      <span style="font-weight:600;color:var(--g900)">{{ contract.property.name }}</span>
    </div>
    <div class="contract-row">
      <span class="contract-row__label">Period</span>
      <span>{{ formatDate(contract.start_date) }} → {{ formatDate(contract.end_date) }}</span>
    </div>
    <div class="contract-row">
      <span class="contract-row__label">Monthly rent</span>
      <span class="tabular-nums" style="font-weight:700;color:var(--amber)">{{ formatNumber(contract.monthly_rent, 'currency') }}</span>
    </div>
  </div>
  <div v-else class="section-empty">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
    <p>No active contract</p>
  </div>
</template>

<style scoped>
.contract-summary { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
.contract-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--g100);
}
.contract-row:last-of-type { border-bottom: none; }
.contract-row__label { color: var(--g500); font-size: 0.8rem; }
.section-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 32px 24px;
  background: var(--g50);
  border: 1px dashed var(--g200);
  border-radius: 10px;
  text-align: center;
  margin-top: 12px;
}
.section-empty svg { width: 36px; height: 36px; color: var(--g300); }
.section-empty p { margin: 0; font-size: 0.875rem; color: var(--g500); }
</style>
