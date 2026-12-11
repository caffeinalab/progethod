<template>
  <Modal :model-value="modelValue" confirmable @update:model-value="close" @confirm="save">
    <div class="flex items-center justify-center w-12 h-12 rounded-xl bg-accent-soft border border-accent/20">
      <IconCalendarStar :size="24" class="text-accent-fg" />
    </div>
    <p class="text-lg font-semibold mt-4 text-ink text-center">
      {{ $t('patron_day.title') }}
    </p>
    <p class="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-muted text-center">
      {{ $t('patron_day.description') }}
    </p>

    <div class="w-full max-w-xs mt-5">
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
          class="h-9 text-sm rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          :class="isSelected(day)
            ? 'bg-accent text-ink-inverse font-semibold'
            : 'text-ink-secondary hover:bg-accent-soft hover:text-accent-fg'"
          :aria-pressed="isSelected(day)"
          @click="selectDay(day)"
        >
          {{ day }}
        </button>
      </div>
    </div>

    <div class="flex items-center gap-3 w-full mt-6">
      <AppButton variant="secondary" class="flex-1" @click="close">
        {{ $t('calendar_page.cancel') }}
      </AppButton>
      <AppButton class="flex-1" @click="save">
        {{ $t('patron_day.save') }}
      </AppButton>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { format } from 'date-fns'
import { IconCalendarStar, IconChevronLeft, IconChevronRight } from '@tabler/icons-vue'
import { activePatronDay, daysInMonth, formatMonthName, type MonthDay } from '~/utils/patronDay'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const preferencesStore = usePreferencesStore()

const selected = ref<MonthDay>(currentPatronDay())
const viewedMonth = ref(selected.value.month)

const viewedMonthDays = computed(() => Array.from({ length: daysInMonth(viewedMonth.value) }, (_, index) => index + 1))

function currentPatronDay(): MonthDay {
  return activePatronDay(preferencesStore.patronDayHistory, format(new Date(), 'yyyy-MM-dd'))
}

watch(() => props.modelValue, (open) => {
  if (!open) { return }
  selected.value = currentPatronDay()
  viewedMonth.value = selected.value.month
})

function shiftViewedMonth(step: number) {
  viewedMonth.value = ((viewedMonth.value - 1 + step + 12) % 12) + 1
}

function isSelected(day: number) {
  return selected.value.month === viewedMonth.value && selected.value.day === day
}

function selectDay(day: number) {
  selected.value = { month: viewedMonth.value, day }
}

function close() {
  emit('update:modelValue', false)
}

function save() {
  preferencesStore.setPatronDay(selected.value)
  close()
}
</script>
