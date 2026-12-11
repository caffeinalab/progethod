<template>
  <div>
    <div class="flex gap-2">
      <button
        v-for="option in presetOptions"
        :key="option"
        type="button"
        class="px-4 py-2 text-sm font-medium rounded-lg border-2 transition-colors"
        :class="hours === option && customHours === null
          ? 'border-accent bg-accent-soft text-accent-fg'
          : 'border-stroke-muted text-ink-muted hover:bg-card-hover'"
        @click="selectPreset(option)"
      >
        {{ option }}h
      </button>
      <button
        type="button"
        class="px-4 py-2 text-sm font-medium rounded-lg border-2 transition-colors"
        :class="customHours !== null
          ? 'border-accent bg-accent-soft text-accent-fg'
          : 'border-stroke-muted text-ink-muted hover:bg-card-hover'"
        @click="enableCustom"
      >
        {{ customLabel }}
      </button>
    </div>
    <div v-if="customHours !== null" class="mt-2 flex items-center gap-2">
      <HoursStepper
        :model-value="customHours"
        :min="min"
        :max="max"
        :step="step"
        @update:model-value="setCustom"
      />
      <span v-if="customHint" class="text-xs text-ink-muted">{{ customHint }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  hours: number | null
  customHours: number | null
  customLabel: string
  customHint?: string
  presetOptions?: number[]
  min?: number
  max?: number
  step?: number
}>(), {
  presetOptions: () => [4, 8],
  min: 0.5,
  max: 8,
  step: 0.5,
})

const emit = defineEmits<{
  'update:hours': [value: number]
  'update:customHours': [value: number | null]
}>()

function selectPreset(option: number) {
  emit('update:customHours', null)
  emit('update:hours', option)
}

function enableCustom() {
  setCustom(props.customHours ?? 1)
}

function setCustom(value: number) {
  emit('update:customHours', value)
  emit('update:hours', value)
}
</script>
