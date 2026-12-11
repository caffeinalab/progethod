<template>
  <div class="inline-flex items-stretch rounded-lg border border-stroke overflow-hidden">
    <button
      type="button"
      class="min-w-8 min-h-9 px-2.5 flex items-center justify-center text-ink-muted hover:bg-card-hover hover:text-ink transition-colors disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      :aria-label="$t('hours_stepper.decrease')"
      :disabled="modelValue <= min"
      @click="nudge(-step)"
    >
      <IconMinus :size="16" />
    </button>
    <output
      v-if="!editable"
      :aria-label="label"
      aria-live="polite"
      class="w-12 flex items-center justify-center text-sm font-medium bg-input text-ink py-2 border-x border-stroke tabular-nums"
    >
      {{ modelValue }}h
    </output>
    <input
      v-else
      :value="modelValue"
      type="number"
      inputmode="decimal"
      :min="min"
      :max="max"
      :step="step"
      :aria-label="label"
      class="hours-stepper-input w-12 text-center text-sm font-medium bg-input text-ink py-2 border-x border-stroke focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      @input="onInput"
    >
    <button
      type="button"
      class="min-w-8 min-h-9 px-2.5 flex items-center justify-center text-ink-muted hover:bg-card-hover hover:text-ink transition-colors disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      :aria-label="$t('hours_stepper.increase')"
      :disabled="modelValue >= max"
      @click="nudge(step)"
    >
      <IconPlus :size="16" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { IconMinus, IconPlus } from '@tabler/icons-vue'

const props = withDefaults(defineProps<{
  modelValue: number
  label?: string
  editable?: boolean
  min?: number
  max?: number
  step?: number
}>(), {
  label: undefined,
  editable: true,
  min: 0.5,
  max: 8,
  step: 0.5,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

function nudge(delta: number) {
  emit('update:modelValue', Math.min(props.max, Math.max(props.min, props.modelValue + delta)))
}

function onInput(event: Event) {
  emit('update:modelValue', Number((event.target as HTMLInputElement).value))
}
</script>

<style scoped>
.hours-stepper-input::-webkit-inner-spin-button,
.hours-stepper-input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.hours-stepper-input { -moz-appearance: textfield; appearance: textfield; }
</style>
