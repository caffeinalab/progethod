<template>
  <button
    :type="type"
    class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    :class="variantClass"
    :disabled="disabled || loading"
    @click="$emit('click', $event)"
  >
    <IconLoader v-if="loading" :size="16" class="animate-spin" />
    <slot />
  </button>
</template>

<script setup lang="ts">
import { IconLoader } from '@tabler/icons-vue'

const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary'
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
}>(), {
  variant: 'primary',
  type: 'button',
  disabled: false,
  loading: false,
})

defineEmits<{
  click: [event: MouseEvent]
}>()

const variantClass = computed(() => {
  if (props.variant === 'secondary') {
    return 'border border-stroke bg-card text-ink hover:bg-card-hover'
  }
  return props.disabled
    ? 'bg-card-hover text-ink-disabled cursor-not-allowed'
    : 'bg-accent text-ink-inverse hover:bg-accent-hover'
})
</script>
