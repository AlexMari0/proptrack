<script setup lang="ts">
import { computed, ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { invoiceService } from '@/services/invoiceService'
import { invoiceKeys } from '@/features/invoices/queries'
import type { Invoice } from '@/types/invoice'
import InvoiceCard from '@/components/payment/InvoiceCard.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import { useMutationRunner } from '@/ui/mutation/useMutationRunner'
import { useToasts } from '@/ui/toast/toasts'

/**
 * A Tenant's Invoices, with their own loading and error states, sending
 * (where `can.send` allows it) and document download.
 */
const props = defineProps<{ tenantId: string }>()

const queryClient = useQueryClient()
const toasts = useToasts()

const filters = computed(() => ({ tenant_id: props.tenantId, per_page: 20 }))
const query = useQuery({
  queryKey: computed(() => invoiceKeys.list(filters.value)),
  queryFn: () => invoiceService.list(filters.value),
})
const invoices = computed(() => query.data.value?.data ?? [])

const sending = useMutationRunner()
const toSend = ref<Invoice | null>(null)

function askToSend(id: string) {
  toSend.value = invoices.value.find((invoice) => invoice.id === id) ?? null
}

async function send() {
  const invoice = toSend.value
  if (!invoice || sending.isPending.value) return
  await sending.run({
    execute: () => invoiceService.send(invoice.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invoiceKeys.all }),
    success: `${invoice.invoice_number} was sent to the Tenant`,
    failure: `Couldn't send ${invoice.invoice_number}. Try again.`,
  })
  toSend.value = null
}

async function download(id: string, invoiceNumber: string) {
  try {
    await invoiceService.downloadDocument(id, invoiceNumber)
  } catch {
    toasts.show('error', `Couldn't download ${invoiceNumber}. Try again.`)
  }
}
</script>

<template>
  <div v-if="query.isPending.value" class="invoice-list" aria-busy="true" aria-label="Loading invoices">
    <div v-for="i in 3" :key="i" class="shimmer" style="height:96px;border-radius:16px;" />
  </div>

  <div v-else-if="query.isError.value" class="alert alert--error" role="alert" style="margin-top:12px">
    Couldn't load the invoices.
    <button type="button" class="btn-ghost" @click="query.refetch()">Try again</button>
  </div>

  <div v-else-if="invoices.length === 0" class="section-empty">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"/>
      <path d="M16 8H8"/><path d="M16 12H8"/><path d="M12 16H8"/>
    </svg>
    <p>No invoices found for this tenant</p>
  </div>

  <div v-else class="invoice-list">
    <InvoiceCard
      v-for="invoice in invoices"
      :key="invoice.id"
      :invoice="invoice"
      :show-actions="invoice.can.send"
      @send="askToSend"
      @download="download"
    />
  </div>

  <ConfirmDialog
    :open="toSend !== null"
    intent="constructive"
    :title="`Send ${toSend?.invoice_number} to the Tenant?`"
    message="The Tenant gets a payment reminder for this Invoice."
    confirm-label="Send"
    :is-pending="sending.isPending.value"
    @confirm="send"
    @cancel="toSend = null"
  />
</template>

<style scoped>
.invoice-list { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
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
