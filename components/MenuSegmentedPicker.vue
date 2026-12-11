<template>
  <div>
    <span class="text-xs font-semibold text-ink-faint uppercase tracking-wider">{{ label }}</span>
    <div class="grid grid-cols-3 gap-1 mt-1.5">
      <button
        v-for="option in options"
        :key="String(option.value)"
        type="button"
        class="flex items-center justify-center gap-1 py-1.5 text-xs rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        :class="modelValue === option.value
          ? 'bg-accent text-ink-inverse font-semibold'
          : 'text-ink-muted hover:text-ink-secondary hover:bg-card-hover'"
        @click.stop="emit('update:modelValue', option.value)"
      >
        <component :is="option.icon" v-if="option.icon" :size="14" />
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts" generic="Value extends string | number">
import type { Component } from 'vue'

defineProps<{
  label: string
  modelValue: Value
  options: Array<{ value: Value, label: string, icon?: Component }>
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Value]
}>()
</script>
