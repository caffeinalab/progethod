<template>
  <button
    type="button"
    class="w-full flex items-center justify-between gap-3 py-1.5 text-sm text-ink-secondary hover:text-accent-fg rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="text-left">{{ label }}</span>
    <ToggleSwitch :model-value="modelValue" />
  </button>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  modelValue: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>
