<script setup lang="ts">
import { useId } from 'vue'
import type { FieldDefinition } from './fields'

/**
 * One labelled text control for a field: its label, `maxlength` and error
 * text come from the field's definition. The error is tied to the control
 * through `aria-describedby`, so it is read out with it.
 */
const props = defineProps<{
  definition: FieldDefinition
  type: 'text' | 'email' | 'tel'
  modelValue: string
  error?: string
  variant?: 'mono'
  placeholder?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const id = useId()

const format = props.definition.format
const maxLength = format?.type === 'digits' ? format.length : props.definition.maxLength
const inputMode = format?.type === 'digits' ? 'numeric' : undefined
</script>

<template>
  <div class="field-editor">
    <label class="form-label" :for="id">
      {{ definition.label }}
      <span v-if="definition.required" class="field-editor__required" aria-hidden="true">*</span>
    </label>
    <input
      :id="id"
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :inputmode="inputMode"
      :maxlength="maxLength"
      :required="definition.required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? `${id}-error` : undefined"
      :class="['form-input', { 'form-input--error': error, 'field-editor__input--mono': variant === 'mono' }]"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <p v-if="error" :id="`${id}-error`" class="form-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.field-editor__required { color: #dc2626; }
.form-input--error { border-color: #dc2626 !important; }
.field-editor__input--mono { font-family: monospace; letter-spacing: 0.08em; }
</style>
