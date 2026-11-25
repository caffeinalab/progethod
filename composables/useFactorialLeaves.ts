import { eachDayOfInterval, format as formatDate, parseISO } from 'date-fns'
import {
  FactorialNotConnectedError,
  getFactorialLeaves,
  isFactorialConfigured,
  isFactorialConnected,
  type FactorialLeave,
} from '~/utils/factorial'
import { FACTORIAL_REMOTE_LEAVE_TYPES, isFactorialRemoteLeaveTypeId } from '~/shared/factorialRemoteLeaveTypes'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'disconnected' | 'error'

// Module-level so every day card shares one fetch per visible week. Not persisted:
// reloaded on week change and after each create, so it never outlives the page.
const leavesByDate = ref<Record<string, FactorialLeave[]>>({})
const status = ref<LoadStatus>('idle')
const loadedRange = ref<{ from: string, to: string } | null>(null)
let latestRequestId = 0

function groupByDate(leaves: FactorialLeave[], from: string, to: string): Record<string, FactorialLeave[]> {
  const grouped: Record<string, FactorialLeave[]> = {}
  for (const leave of leaves) {
    const start = leave.startOn > from ? leave.startOn : from
    const end = leave.finishOn < to ? leave.finishOn : to
    if (start > end) { continue }
    for (const day of eachDayOfInterval({ start: parseISO(start), end: parseISO(end) })) {
      const dateKey = formatDate(day, 'yyyy-MM-dd')
      ;(grouped[dateKey] ||= []).push(leave)
    }
  }
  return grouped
}

async function loadRange(from: string, to: string, { interactive = false } = {}) {
  const requestId = ++latestRequestId
  loadedRange.value = { from, to }
  if (!isFactorialConfigured()) { return }
  if (!interactive && !isFactorialConnected()) {
    status.value = 'disconnected'
    leavesByDate.value = {}
    return
  }
  status.value = 'loading'
  try {
    const result = await getFactorialLeaves(from, to, { interactive })
    if (requestId !== latestRequestId) { return }
    leavesByDate.value = groupByDate(result.leaves, from, to)
    status.value = 'ready'
  } catch (error) {
    if (requestId !== latestRequestId) { return }
    leavesByDate.value = {}
    status.value = error instanceof FactorialNotConnectedError ? 'disconnected' : 'error'
    if (interactive) { throw error }
  }
}

function isRemote(leave: FactorialLeave): boolean {
  return isFactorialRemoteLeaveTypeId(leave.leaveTypeId)
}

// Shows the created leave right away; the following reload replaces it with Factorial's state.
function addLeave(date: string, leave: FactorialLeave) {
  const leaveTypeName = leave.leaveTypeName
    ?? FACTORIAL_REMOTE_LEAVE_TYPES.find(leaveType => leaveType.id === leave.leaveTypeId)?.name
    ?? null
  leavesByDate.value = { ...leavesByDate.value, [date]: [...(leavesByDate.value[date] || []), { ...leave, leaveTypeName }] }
}

async function reload({ interactive = false } = {}) {
  if (!loadedRange.value) { return }
  await loadRange(loadedRange.value.from, loadedRange.value.to, { interactive })
}

export function useFactorialLeaves() {
  return {
    leavesByDate: readonly(leavesByDate),
    status: readonly(status),
    loadRange,
    reload,
    addLeave,
    isRemote,
  }
}
