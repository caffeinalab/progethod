<template>
  <div>
    <div class="flex items-center justify-between mb-2">
      <IconButton variant="ghost" :aria-label="$t('patron_day.previous_month')" @click="shiftViewedMonth(-1)">
        <IconChevronLeft :size="18" />
      </IconButton>
      <span class="text-sm font-semibold text-ink capitalize">{{ formatMonthName(viewedMonth) }}</span>
      <IconButton variant="ghost" :aria-label="$t('patron_day.next_month')" @click="shiftViewedMonth(1)">
        <IconChevronRight :size="18" />
      </IconButton>
    </div>
    <div class="grid grid-cols-7 gap-1">
      <button
        v-for="day in viewedMonthDays"
        :key="day"
        type="button"
        class="h-8 text-sm rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        :class="isSelected(day)
          ? 'bg-accent text-ink-inverse font-semibold'
          : 'text-ink-secondary hover:bg-accent-soft hover:text-accent-fg'"
        :aria-pressed="isSelected(day)"
        @click="emit('update:modelValue', { month: viewedMonth, day })"
      >
        {{ day }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-vue'
import { daysInMonth, formatMonthName, type MonthDay } from '~/utils/patronDay'

const props = defineProps<{ modelValue: MonthDay }>()
const emit = defineEmits<{ 'update:modelValue': [value: MonthDay] }>()

const viewedMonth = ref(props.modelValue.month)

watch(() => props.modelValue.month, (month) => { viewedMonth.value = month })

const viewedMonthDays = computed(() => Array.from({ length: daysInMonth(viewedMonth.value) }, (_, index) => index + 1))

function shiftViewedMonth(step: number) {
  viewedMonth.value = ((viewedMonth.value - 1 + step + 12) % 12) + 1
}

function isSelected(day: number) {
  return props.modelValue.month === viewedMonth.value && props.modelValue.day === day
}
</script>
