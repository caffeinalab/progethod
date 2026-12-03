<template>
  <DayStatBadge
    v-if="remoteLeave"
    :value="remoteLeave.approved === null ? $t('factorial.pending_badge') : $t('factorial.checked_in')"
    :variant="remoteLeave.approved === null ? 'warning' : 'success'"
    clickable
    :title="$t('factorial.checked_in_hint')"
    @click="showModal = true"
  />
  <DayStatBadge
    v-else-if="!hasOtherLeave"
    :value="$t('factorial.check_in')"
    :variant="isMissing ? 'danger' : 'default'"
    clickable
    :title="$t('factorial.check_in_hint')"
    @click="showModal = true"
  />
  <FactorialRemoteModal v-model="showModal" :day="day" />
</template>

<script setup lang="ts">
import { format as formatDate } from 'date-fns'

const props = defineProps<{
  day: string
}>()

const factorialLeaves = useFactorialLeaves()
const { today } = useLiveToday()
const showModal = ref(false)

const dayLeaves = computed(() => factorialLeaves.leavesByDate.value[props.day] || [])
const remoteLeave = computed(() => dayLeaves.value.find(leave => factorialLeaves.isRemote(leave)) ?? null)
// A non-remote Factorial leave (e.g. Ferie) already covers the day: nothing to check in.
const hasOtherLeave = computed(() => dayLeaves.value.length > 0)
// Only when the day's state is known: while loading or after a failed load a check-in may exist.
const isMissing = computed(() =>
  props.day <= formatDate(today.value, 'yyyy-MM-dd')
  && ['ready', 'disconnected'].includes(factorialLeaves.status.value),
)
</script>
