<template>
  <div>
    <div class="flex items-center gap-3">
      <h2 class="capitalize text-xl font-bold leading-tight text-ink w-40 shrink-0">
        {{ formatDate(day, 'EEEE do', { locale: it }) }}
      </h2>
      <LocationInput v-model="location" variant="text" @update:model-value="handleLocationChange" />

      <div class="flex items-center gap-2 ml-auto">
        <template v-if="isWorkingDay && isFactorialConfigured()">
          <FactorialCheckIn :day="dayId" />
          <div class="w-px h-6 bg-stroke" aria-hidden="true" />
        </template>
        <DayStatBadge :label="$t('total')" :value="formattedTotalHours" />
        <DayStatBadge
          v-if="holidayName"
          :label="$t('calendar_page.holiday_label')"
          :value="holidayName"
          variant="holiday"
        />
        <DayStatBadge
          v-if="(leaveHours || 0) > 0"
          :label="$t('calendar_page.leave_label')"
          :value="formattedLeaveHours"
          variant="accent"
        />
        <DayStatBadge
          :label="$t('wethod_tracked_short')"
          :value="formattedTrackedHours"
          :variant="trackedBadgeVariant"
          clickable
          :title="$t('wethod_hours_modal.open_hint')"
          @click="showWethodHoursModal = true"
        />
      </div>
    </div>
    <div v-if="totalNotAdjustable || adjustmentWentWrong" class="mt-4 space-y-2">
      <Alert v-if="totalNotAdjustable" :message="$t('errors.total_not_adjustable')" level="error" />
      <Alert v-if="adjustmentWentWrong" :message="$t('errors.error_during_adjustment')" level="error" />
    </div>
    <div class="entries-table mb-4 mt-4">
      <div />
      <div :class="headerClass">{{ $t('project') }}</div>
      <div class="text-center" :class="headerClass">{{ $t('duration') }}</div>
      <div :class="headerClass">{{ $t('notes') }}</div>
      <div />
      <div />
      <LeaveEntryRow
        v-for="leaveEntry in leaveEntries || []"
        :key="`leave_${leaveEntry.projectId}_${leaveEntry.isPending}`"
        :entry="leaveEntry"
      />
      <template v-for="(entry, entryIndex) in entries" :key="`row_${entry.id}`">
        <div
          class="entry-row col-span-full grid grid-cols-subgrid items-start rounded transition-shadow duration-100"
          :class="focused && focusedEntryIndex === entryIndex ? 'ring-2 ring-focus-ring ring-offset-1 ring-offset-card' : ''"
        >
          <TimeEntryItem
            :ref="(el: any) => { entryRefs[entryIndex] = el }"
            :model-value="entry.data"
            :disabled="entry.synced"
            @update:model-value="handleUpdateEvent(entry.id, $event)"
            @user-submit="handleSubmit()"
          />
          <div class="flex justify-center items-center h-10">
            <IconButton variant="danger" :disabled="entry.synced" @click="removeEntry(entry.id)">
              <IconTrash :size="16" :stroke-width="1.5" />
            </IconButton>
          </div>
        </div>
      </template>
    </div>
    <div class="flex items-center gap-2" style="padding-left: calc(1.25rem + 0.5rem)">
      <IconButton variant="add" :title="$t('actions')" aria-label="Aggiungi riga" @click="addEntry()">
        <IconPlus :size="18" />
      </IconButton>
      <div class="w-px h-6 bg-stroke" aria-hidden="true" />
      <IconButton variant="gcal" :title="$t('keyboard_shortcuts.import_gcal')" @click="fetchGCal">
        <IconsGoogleCalendarIcon :size="18" />
      </IconButton>
      <IconButton variant="jira" :title="isJiraConfigured ? $t('jira.fetch_activity') : $t('jira.login')" @click="handleJiraClick">
        <IconsJiraIcon :size="18" />
      </IconButton>
      <IconButton
        variant="gitlab"
        :title="isGitlabConfigured ? $t('gitlab.fetch_activity') : $t('gitlab.login')"
        @click="handleGitlabClick"
        @mouseenter="prefetchGitlab"
        @focus="prefetchGitlab"
      >
        <IconsGitlabIcon :size="18" />
      </IconButton>
      <div class="flex-1" />
      <div class="flex items-center gap-2">
        <IconButton variant="submit" :disabled="disableSubmission" :title="$t('submit_daily_timesheet')" @click="submitDay">
          <IconSend :size="16" :stroke-width="1.5" />
        </IconButton>
        <IconButton variant="danger" :title="$t('reset_day')" @click="nukeDay">
          <IconTrashX :size="16" :stroke-width="1.5" />
        </IconButton>
      </div>
    </div>
    <NukeTimesheetModal v-model="showNukeModal" :day-entries="entries" :day="dayId" />
    <SubmitTimesheetModal v-model="showSubmitModal" :timesheet-data="timesheetData" />
    <JiraActivityModal v-model="showJiraModal" :day="dayId" @select="handleJiraIssueSelect" />
    <GitlabActivityModal v-model="showGitlabModal" :day="dayId" @select="handleGitlabCommitSelect" />
    <WethodHoursModal v-model="showWethodHoursModal" :day="dayId" :expected-hours="wethodHours" />
  </div>
</template>

<script setup lang="ts">
import { IconTrash, IconPlus, IconSend, IconTrashX } from '@tabler/icons-vue'
import { format as formatDate } from 'date-fns'
import { it } from 'date-fns/locale'
import { formatDecimalHoursLabel, formatDurationLabel } from '~/utils/duration'
import { effectiveWethodHours } from '~/utils/effectiveHours'
import { prepareForSubmission } from '~/utils/timesheetMapper'
import { getEvents, mapEventsToTimesheetEntries } from '~/utils/gCal'
import { connectJira } from '~/utils/jira'
import { connectGitlab, prefetchGitlabActivity } from '~/utils/gitlab'
import { isFactorialConfigured } from '~/utils/factorial'
import { TranslatableError } from '~/utils/localizableErrors'
import type { DayLeaveEntry } from '~/utils/plannings'

const props = defineProps<{
  day: Date
  wethodHours?: number | null
  leaveHours?: number | null
  leaveEntries?: DayLeaveEntry[]
  holidayName?: string
  focused?: boolean
}>()

const { t } = useI18n()
const userStore = useUserStore()
const entriesStore = useEntriesStore()
const projectsStore = useProjectsStore()
const apiDataStore = useApiDataStore()
const eventBus = useEventBus()

const DAY_DURATION = 60 * 8

const adjustmentWentWrong = ref(false)
const location = ref('home')
const showNukeModal = ref(false)
const showSubmitModal = ref(false)
const showJiraModal = ref(false)
const showGitlabModal = ref(false)
const showWethodHoursModal = ref(false)
const timesheetData = ref<unknown[]>([])
const focusedEntryIndex = ref(0)
const entryRefs = ref<Record<number, any>>({})

const isJiraConfigured = computed(() => userStore.isJiraConfigured)
const isGitlabConfigured = computed(() => userStore.isGitlabConfigured)
const dayId = computed(() => formatDate(props.day, 'yyyy-MM-dd'))
const isWorkingDay = computed(() => ![0, 6].includes(props.day.getDay()) && !props.holidayName)
const entries = computed(() => entriesStore.entries.filter(entry => entry.day === dayId.value))
const headerClass = computed(() => entries.value.length || props.leaveEntries?.length ? 'entries-th' : 'entries-th-muted')
const disableSubmission = computed(() => entries.value.every(entry => entry.synced))
const totalDuration = computed(() => entries.value.reduce((sum, entry) => sum + (entry.data.duration || 0), 0))
const totalDecimalDuration = computed(() => entries.value.reduce((sum, entry) => ((sum * 10) + (entry.data.decimal_duration || 0) * 10) / 10, 0))

const holidayHoursValue = computed(() => {
  if (!props.holidayName) { return 0 }
  const dayOfWeek = props.day.getDay()
  return (dayOfWeek !== 0 && dayOfWeek !== 6) ? 8 : 0
})

const syncedLocalHours = computed(() =>
  entries.value
    .filter(entry => entry.synced)
    .reduce((sum, entry) => sum + (entry.data.duration || 0), 0) / 60,
)

const effectiveTrackedHours = computed(() => effectiveWethodHours({
  rawWethod: props.wethodHours,
  syncedLocalHours: syncedLocalHours.value,
  leaveHours: props.leaveHours,
  holidayHours: holidayHoursValue.value,
}))

const formattedTotalHours = computed(() => formatDurationLabel(totalDuration.value + (props.leaveHours || 0) * 60))
const formattedTrackedHours = computed(() => formatDecimalHoursLabel(effectiveTrackedHours.value))
const formattedLeaveHours = computed(() => formatDecimalHoursLabel(props.leaveHours || 0))

const trackedBadgeVariant = computed(() => {
  const value = effectiveTrackedHours.value
  if (value === 0) { return 'default' as const }
  if (value >= 8) { return 'success' as const }
  return 'warning' as const
})

const totalNotAdjustable = computed(() => totalDuration.value >= DAY_DURATION && totalDuration.value % 60)

onMounted(() => {
  location.value = entries.value.reduce((acc, entry) => {
    if (entry.data.location && acc !== entry.data.location) { acc = entry.data.location }
    return acc
  }, location.value)
  eventBus.on('shortcut:submit-day', handleShortcutSubmit)
  eventBus.on('shortcut:nuke-day', handleShortcutNuke)
})

onBeforeUnmount(() => {
  eventBus.off('shortcut:submit-day', handleShortcutSubmit)
  eventBus.off('shortcut:nuke-day', handleShortcutNuke)
})

function addEntry({ focus = true } = {}) {
  entriesStore.add({ day: dayId.value, data: { location: location.value } })
  if (focus) {
    nextTick(() => {
      const newIndex = entries.value.length - 1
      entryRefs.value[newIndex]?.focusProject()
    })
  }
}

function removeEntry(id: string) {
  entriesStore.remove(id)
  adjustDecimals()
}

function handleUpdateEvent(id: string, data: any) {
  entriesStore.update({ id, data })
  adjustDecimals()
}

function handleSubmit() {
  addEntry()
  nextTick(() => { focusedEntryIndex.value = entries.value.length - 1 })
}

function adjustDecimals() {
  const total = totalDuration.value
  if (total % 60) { return }
  entries.value.forEach(entry => entriesStore.resetAdjustment(entry.id))
  const provisionalDecimalDuration = entries.value.reduce((sum, entry) => sum + (entry.data.decimal_duration || 0), 0)
  let totalAdjustmentsRequired = ((total / 60) * 10 - (provisionalDecimalDuration * 10)) / 10
  const adjustableEntries = entries.value
    .filter(entry => entry.data.requires_adjustment)
    .sort((first, second) => (first.data.duration || 0) < (second.data.duration || 0) ? 1 : -1)
  const adjustment = 0.1
  let entry: any = true
  while (totalAdjustmentsRequired > 0 && entry) {
    entry = adjustableEntries.find(candidate => !candidate.data.adjusted)
    if (entry) { entriesStore.adjust({ id: entry.id, adjustment }) }
    totalAdjustmentsRequired = (totalAdjustmentsRequired * 10 - adjustment * 10) / 10
  }
  adjustmentWentWrong.value = totalDecimalDuration.value * 60 !== total
}

function handleLocationChange(newLocation: string) {
  entries.value
    .filter(entry => entry.data.location !== newLocation && !entry.synced)
    .forEach(({ id }) => entriesStore.updateLocation({ id, location: newLocation }))
}

function nukeDay() { showNukeModal.value = true }

function submitDay() {
  const dayEntries = [{ day: dayId.value, entries: entries.value }]
  try {
    timesheetData.value = prepareForSubmission(dayEntries, projectsStore.projects, apiDataStore.projects, userStore.info.employee_id)
    showSubmitModal.value = true
  } catch (error: any) {
    let message = error.message
    if (error instanceof TranslatableError) { message = t(error.message, error.errorData) }
    alert(message)
  }
}

async function handleJiraClick() {
  if (!isJiraConfigured.value) {
    try { await connectJira() }
    catch (error: any) { alert('Jira login failed: ' + (error.response?.data?.message || error.message)); return }
  }
  showJiraModal.value = true
}

function handleJiraIssueSelect(issue: { key: string; summary: string }) {
  const notes = `${issue.key} | ${issue.summary}`
  entriesStore.add({ day: dayId.value, data: { location: location.value, notes } })
}

function prefetchGitlab() {
  if (isGitlabConfigured.value) { prefetchGitlabActivity(dayId.value) }
}

async function handleGitlabClick() {
  if (!isGitlabConfigured.value) {
    try { await connectGitlab() }
    catch (error: any) { alert('GitLab login failed: ' + (error.response?.data?.message || error.message)); return }
  }
  showGitlabModal.value = true
}

function handleGitlabCommitSelect(commit: { title: string }) {
  entriesStore.add({ day: dayId.value, data: { location: location.value, notes: commit.title } })
}

async function fetchGCal() {
  try {
    const userProjects = projectsStore.projects
    const events = await getEvents(props.day)
    const entriesFromCalendar = mapEventsToTimesheetEntries(
      events,
      entries.value,
      userProjects,
      apiDataStore.projects,
    )
    entriesFromCalendar.forEach((entry: any) =>
      entriesStore.add({ day: dayId.value, data: { location: location.value, ...entry } }),
    )
    if (entriesFromCalendar.length) { adjustDecimals() }
  } catch (error: any) {
    alert(t('error') + ': ' + (error.message || 'Google Calendar non raggiungibile'))
  }
}

function focusFirstEntry() { focusedEntryIndex.value = 0 }
function focusPrevEntry() { if (focusedEntryIndex.value > 0) { focusedEntryIndex.value-- } }
function focusNextEntry() { if (focusedEntryIndex.value < entries.value.length - 1) { focusedEntryIndex.value++ } }
function editCurrentEntry() {
  nextTick(() => { entryRefs.value[focusedEntryIndex.value]?.focusProject() })
}

function handleShortcutSubmit() { if (props.focused) { submitDay() } }
function handleShortcutNuke() { if (props.focused) { nukeDay() } }

defineExpose({ addEntry, focusFirstEntry, focusPrevEntry, focusNextEntry, editCurrentEntry, fetchGCal, handleJiraClick, handleGitlabClick })
</script>

<style>
  @reference "~/assets/css/tailwind.css";
  .entries-table {
    display: grid;
    grid-template-columns: [status] 1.25rem [project] 14rem [duration] 4rem [notes] minmax(0, 1fr) [location] 2.5rem [delete] 2.5rem;
    grid-template-rows: auto;
    justify-items: stretch;
    align-items: center;
    grid-gap: 0.5rem 0.5rem;
  }
  .entry-row {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    justify-items: stretch;
    align-items: start;
    padding: 0.25rem 0;
  }
  .entries-th { @apply w-full text-ink text-sm font-bold leading-tight tracking-normal }
  .entries-th-muted { @apply w-full text-ink-faint text-xs font-medium leading-tight tracking-normal }
</style>
