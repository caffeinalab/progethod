<template>
  <div
    class="inline-grid auto-cols-fr grid-flow-col items-center gap-1 p-0.5 bg-page rounded-full shadow"
    role="radiogroup"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="modelValue === option.value"
      class="flex items-center justify-center gap-1.5 px-4 py-1.5 whitespace-nowrap min-h-6 text-xs font-semibold rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      :class="modelValue === option.value
        ? 'bg-accent text-ink-inverse cursor-default'
        : 'text-ink-muted hover:text-ink-secondary hover:bg-card-hover cursor-pointer'"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: string | null
  options: Array<{ value: string, label: string }>
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>
