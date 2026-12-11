<template>
  <Modal :model-value="modelValue" :confirmable="canConfirm" @update:model-value="close" @confirm="confirm">
    <div class="flex items-center justify-center w-12 h-12 rounded-xl bg-accent-soft border border-accent/20">
      <IconMapPinCheck :size="24" class="text-accent-fg" />
    </div>
    <p class="text-lg font-semibold mt-4 text-ink text-center">
      {{ remoteLeave ? $t('factorial.checked_in') : $t('factorial.check_in_title') }}
    </p>
    <p class="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-muted text-center capitalize">{{ dayLabel }}</p>

    <div class="w-full mt-5 space-y-4">
      <LoadingState v-if="isLoading" :message="$t('factorial.loading')" />
      <Alert v-else-if="loadError" level="error" :message="loadError" />
      <dl v-else-if="remoteLeave" class="w-full space-y-1">
        <div class="flex items-center justify-between text-sm px-3 py-2 rounded-lg bg-card-hover">
          <dt class="text-ink-muted">{{ $t('factorial.type_label') }}</dt>
          <dd class="font-semibold text-ink">{{ remoteLeave.leaveTypeName || $t('factorial.unknown_type') }}</dd>
        </div>
        <div v-if="remoteLeave.hours !== null" class="flex items-center justify-between text-sm px-3 py-2 rounded-lg bg-card-hover">
          <dt class="text-ink-muted">{{ $t('factorial.hours_label') }}</dt>
          <dd class="font-semibold text-ink">{{ formatDecimalHoursLabel(remoteLeave.hours) }}</dd>
        </div>
        <div class="flex items-center justify-between text-sm px-3 py-2 rounded-lg bg-card-hover">
          <dt class="text-ink-muted">{{ $t('factorial.status_label') }}</dt>
          <dd class="font-semibold" :class="remoteLeave.approved === null ? 'text-warning-text' : 'text-success-text'">
            {{ remoteLeave.approved === null ? $t('factorial.status_pending') : $t('factorial.status_approved') }}
          </dd>
        </div>
      </dl>
      <Alert
        v-else-if="dayLeaves.length"
        level="warning"
        :title="$t('factorial.already_registered')"
        :message="dayLeaves.map(leave => describeFactorialLeave(leave, t)).join(', ')"
      />
      <template v-else>
        <div class="flex justify-center">
          <SegmentedChoice v-model="selectedTypeId" :options="choiceOptions" />
        </div>
        <div class="flex justify-center">
          <HoursStepper
            v-model="hours"
            :label="$t('factorial.hours_label')"
            :min="FACTORIAL_CHECK_IN_MIN_HOURS"
            :max="FACTORIAL_CHECK_IN_FULL_DAY_HOURS"
            :step="1"
            :editable="false"
          />
        </div>
        <p class="text-xs text-ink-muted text-center">{{ $t('factorial.cannot_undo') }}</p>
      </template>
      <Alert v-if="submitError" level="error" :message="submitError" />

      <div class="flex items-center gap-3">
        <AppButton variant="secondary" class="flex-1" @click="close">
          {{ dayLeaves.length ? $t('factorial.close') : $t('calendar_page.cancel') }}
        </AppButton>
        <AppButton v-if="loadError" class="flex-1" @click="load">{{ $t('factorial.retry') }}</AppButton>
        <AppButton
          v-else-if="!dayLeaves.length"
          class="flex-1"
          :disabled="!canConfirm"
          :loading="isSubmitting"
          @click="confirm"
        >
          {{ $t('factorial.check_in_action') }}
        </AppButton>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { IconMapPinCheck } from '@tabler/icons-vue'
import { format as formatDate, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { createFactorialRemoteLeave, describeFactorialLeave } from '~/utils/factorial'
import { formatDecimalHoursLabel } from '~/utils/duration'
import {
  FACTORIAL_CHECK_IN_FULL_DAY_HOURS,
  FACTORIAL_CHECK_IN_MIN_HOURS,
  FACTORIAL_REMOTE_LEAVE_TYPES,
  isFactorialCheckInHours,
} from '~/shared/factorialRemoteLeaveTypes'

const props = defineProps<{
  modelValue: boolean
  day: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const { t } = useI18n()
const factorialLeaves = useFactorialLeaves()
const preferencesStore = usePreferencesStore()

const selectedTypeId = ref<string | null>(null)
const hours = ref(FACTORIAL_CHECK_IN_FULL_DAY_HOURS)
const isSubmitting = ref(false)
const submitError = ref<string | null>(null)
const loadError = ref<string | null>(null)

const choiceOptions = FACTORIAL_REMOTE_LEAVE_TYPES.map(leaveType => ({ value: leaveType.id, label: leaveType.name }))
const dayLeaves = computed(() => factorialLeaves.leavesByDate.value[props.day] || [])
const remoteLeave = computed(() => dayLeaves.value.find(leave => factorialLeaves.isRemote(leave)) ?? null)
const isLoading = computed(() => factorialLeaves.status.value === 'loading')
const dayLabel = computed(() => formatDate(parseISO(props.day), 'EEEE d MMMM yyyy', { locale: it }))
const canConfirm = computed(() =>
  !!selectedTypeId.value && isFactorialCheckInHours(hours.value) && !isSubmitting.value && !isLoading.value && !loadError.value && !dayLeaves.value.length,
)

function errorMessage(error: any): string {
  if ((error?.status ?? error?.response?.status) === 409) { return t('factorial.already_registered') }
  return error?.data?.message || error?.message || t('factorial.unknown_error')
}

async function load() {
  loadError.value = null
  try {
    if (factorialLeaves.status.value !== 'ready') { await factorialLeaves.reload({ interactive: true }) }
  } catch (error) {
    loadError.value = errorMessage(error)
  }
}

async function confirm() {
  if (!canConfirm.value || !selectedTypeId.value) { return }
  isSubmitting.value = true
  submitError.value = null
  try {
    const leave = await createFactorialRemoteLeave(props.day, selectedTypeId.value, hours.value)
    factorialLeaves.addLeave(props.day, leave)
    close()
  } catch (error) {
    submitError.value = errorMessage(error)
    await factorialLeaves.reload()
  } finally {
    isSubmitting.value = false
  }
}

function close() {
  emit('update:modelValue', false)
}

watch(() => props.modelValue, (open) => {
  if (!open) { return }
  submitError.value = null
  selectedTypeId.value = preferencesStore.factorialCheckInTypeId
  hours.value = FACTORIAL_CHECK_IN_FULL_DAY_HOURS
  void load()
})
</script>
