// Caffeina's Factorial leave types used to declare remote work, in display order.
// Shared by the SPA (default check-in preference) and the factorial-leaves function (allowlist).
export const FACTORIAL_REMOTE_LEAVE_TYPES = [
  { id: '2884544', name: 'WFH' },
  { id: '2967739', name: 'Telelavoro' },
  { id: '2884557', name: 'Fuori sede' }
]

export const DEFAULT_FACTORIAL_REMOTE_LEAVE_TYPE_ID = FACTORIAL_REMOTE_LEAVE_TYPES[0].id

export function isFactorialRemoteLeaveTypeId (value) {
  return FACTORIAL_REMOTE_LEAVE_TYPES.some(leaveType => leaveType.id === String(value))
}

export const FACTORIAL_CHECK_IN_FULL_DAY_HOURS = 8
export const FACTORIAL_CHECK_IN_MIN_HOURS = 1

export function isFactorialCheckInHours (value) {
  return Number.isInteger(value) && value >= FACTORIAL_CHECK_IN_MIN_HOURS && value <= FACTORIAL_CHECK_IN_FULL_DAY_HOURS
}
