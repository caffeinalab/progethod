<template>
  <PanelModal :model-value="modelValue" :title="$t('settings.title')" max-width-class="max-w-md" body-class="px-6 pb-6" @update:model-value="close">
    <div class="space-y-6">
      <section class="space-y-4">
        <h3 class="text-sm font-semibold text-ink">{{ $t('settings.section_timesheet') }}</h3>
        <MenuSegmentedPicker
          :label="$t('duration_rounding_label')"
          :model-value="preferencesStore.durationRoundingMinutes"
          :options="durationRoundingOptions"
          @update:model-value="preferencesStore.setDurationRoundingMinutes"
        />
        <MenuSegmentedPicker
          v-if="isFactorialConfigured()"
          :label="$t('factorial.default_type_label')"
          :model-value="preferencesStore.factorialCheckInTypeId"
          :options="checkInTypeOptions"
          @update:model-value="preferencesStore.setFactorialCheckInTypeId"
        />
        <SettingToggleRow
          :label="$t('require_confirm_on_submit_short')"
          :model-value="preferencesStore.isConfirmOnSubmitRequired"
          @update:model-value="preferencesStore.setRequireSubmitConfirmation"
        />
      </section>

      <section class="space-y-2 border-t border-stroke-muted pt-5">
        <h3 class="text-sm font-semibold text-ink">{{ $t('settings.section_calendar') }}</h3>
        <button
          type="button"
          class="w-full flex items-center justify-between gap-3 py-1.5 text-sm text-ink-secondary hover:text-accent-fg rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          :aria-expanded="showPatronDayPicker"
          @click="showPatronDayPicker = !showPatronDayPicker"
        >
          <span>{{ $t('patron_day.label') }}</span>
          <span class="flex items-center gap-1.5 text-ink">
            <IconCalendarStar :size="16" :stroke-width="1.5" />
            {{ formatMonthDay(patronDay) }}
            <IconChevronDown :size="16" class="transition-transform" :class="{ 'rotate-180': showPatronDayPicker }" />
          </span>
        </button>
        <div v-if="showPatronDayPicker" class="space-y-3">
          <MonthDayPicker :model-value="patronDay" @update:model-value="preferencesStore.setPatronDay" />
        </div>
        <p class="text-xs leading-relaxed text-ink-muted">{{ $t('patron_day.description') }}</p>
      </section>

      <section class="space-y-4 border-t border-stroke-muted pt-5">
        <h3 class="text-sm font-semibold text-ink">{{ $t('settings.section_appearance') }}</h3>
        <MenuSegmentedPicker
          :label="$t('theme_label')"
          :model-value="preferencesStore.theme"
          :options="themeOptions"
          @update:model-value="preferencesStore.setTheme"
        />
        <SettingToggleRow
          :label="$t('high_contrast')"
          :model-value="preferencesStore.highContrast"
          @update:model-value="preferencesStore.setHighContrast"
        />
        <!-- A/B week layouts — temporary; remove with components/ab-week-layouts/ -->
        <MenuSegmentedPicker
          :label="$t('week_layout_label')"
          :model-value="preferencesStore.weekLayout"
          :options="weekLayoutOptions"
          @update:model-value="preferencesStore.setWeekLayout"
        />
      </section>
    </div>
  </PanelModal>
</template>

<script setup lang="ts">
import { format } from 'date-fns'
import { IconCalendarStar, IconChevronDown, IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-vue'
import { DURATION_ROUNDING_OPTIONS } from '~/stores/preferences'
import { FACTORIAL_REMOTE_LEAVE_TYPES } from '~/shared/factorialRemoteLeaveTypes'
import { isFactorialConfigured } from '~/utils/factorial'
import { activePatronDay, formatMonthDay } from '~/utils/patronDay'
import { WEEK_LAYOUT_KEYS, type WeekLayoutKey } from '~/components/ab-week-layouts/types'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const { t } = useI18n()
const preferencesStore = usePreferencesStore()
const { today } = useLiveToday()

const showPatronDayPicker = ref(false)

watch(() => props.modelValue, (open) => {
  if (open) { showPatronDayPicker.value = false }
})

const patronDay = computed(() => activePatronDay(preferencesStore.patronDayHistory, format(today.value, 'yyyy-MM-dd')))

const durationRoundingOptions = computed(() =>
  DURATION_ROUNDING_OPTIONS.map(minutes => ({
    value: minutes,
    label: minutes === 0 ? t('duration_rounding_none') : `${minutes} min`,
  })),
)
const checkInTypeOptions = FACTORIAL_REMOTE_LEAVE_TYPES.map(leaveType => ({ value: leaveType.id, label: leaveType.name }))
const themeOptions = computed(() => [
  { value: 'auto' as const, label: 'Auto', icon: IconDeviceDesktop },
  { value: 'light' as const, label: t('theme_light'), icon: IconSun },
  { value: 'dark' as const, label: t('theme_dark'), icon: IconMoon },
])
// A/B week layouts — temporary; remove with components/ab-week-layouts/
const weekLayoutOptions = computed(() =>
  WEEK_LAYOUT_KEYS.map(key => ({ value: key as WeekLayoutKey, label: t(`week_layout_${key}`) })),
)

function close() {
  emit('update:modelValue', false)
}
</script>
