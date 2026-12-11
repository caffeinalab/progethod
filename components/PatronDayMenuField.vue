<template>
  <div>
    <span class="text-xs font-semibold text-ink-faint uppercase tracking-wider">{{ $t('patron_day.label') }}</span>
    <button
      type="button"
      class="w-full flex items-center gap-2 mt-1.5 px-2.5 py-1.5 text-xs rounded border border-stroke text-ink-secondary hover:text-accent-fg hover:bg-card-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      @click.stop="emit('open')"
    >
      <IconCalendarStar :size="16" :stroke-width="1.5" />
      <span>{{ formatMonthDay(patronDay) }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { format } from 'date-fns'
import { IconCalendarStar } from '@tabler/icons-vue'
import { activePatronDay, formatMonthDay } from '~/utils/patronDay'

const emit = defineEmits<{ open: [] }>()

const preferencesStore = usePreferencesStore()
const { today } = useLiveToday()

const patronDay = computed(() => activePatronDay(preferencesStore.patronDayHistory, format(today.value, 'yyyy-MM-dd')))
</script>
