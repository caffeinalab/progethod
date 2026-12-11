import { JSONResponse } from '../utils/response'
import {
  FACTORIAL_CHECK_IN_FULL_DAY_HOURS,
  isFactorialCheckInHours,
  isFactorialRemoteLeaveTypeId
} from '../../shared/factorialRemoteLeaveTypes.js'

const FACTORIAL_API = 'https://api.factorialhr.com/api/2026-10-01/resources'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

class FactorialError extends Error {
  constructor (status, body) {
    super(body)
    this.status = status
  }
}

function factorialClient (accessToken) {
  async function call (method, path, body) {
    const response = await fetch(`${FACTORIAL_API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    })
    if (!response.ok) {
      console.warn(`[factorial-leaves] ${method} ${path.split('?')[0]} failed with ${response.status}`)
      throw new FactorialError(response.status, await response.text())
    }
    return response.json()
  }
  return { call }
}

async function getEmployeeId (client) {
  const credentials = await client.call('GET', '/api_public/credentials')
  const employeeId = credentials.data?.[0]?.employee_id
  if (!employeeId) { throw new FactorialError(403, 'Factorial token is not linked to an employee') }
  return String(employeeId)
}

function normalizeLeave (leave, leaveTypeNames = {}) {
  const leaveTypeId = String(leave.leave_type_id)
  return {
    id: String(leave.id),
    leaveTypeId,
    leaveTypeName: leave.leave_type_name ?? leaveTypeNames[leaveTypeId] ?? null,
    startOn: leave.start_on,
    finishOn: leave.finish_on ?? leave.start_on,
    halfDay: leave.half_day ?? null,
    hours: typeof leave.hours_amount_in_cents === 'number' ? leave.hours_amount_in_cents / 100 : null,
    approved: leave.approved ?? null
  }
}

async function listLeaves (client, employeeId, from, to, leaveTypeNames) {
  const query = new URLSearchParams({ 'employee_ids[]': employeeId, from, to, approved: 'true', include_pending: 'true' })
  const leaves = await client.call('GET', `/timeoff/leaves?${query}`)
  return (leaves.data || []).map(leave => normalizeLeave(leave, leaveTypeNames))
}

// The leaves list may not carry the type name, so names come from the employee's policy types.
async function listLeaveTypeNames (client, employeeId, referenceDate) {
  const query = new URLSearchParams({ employee_id: employeeId, reference_date: referenceDate })
  const leaveTypes = await client.call('GET', `/timeoff/leave_types?${query}`)
  return Object.fromEntries((leaveTypes.data || [])
    .map(leaveType => [String(leaveType.id), leaveType.translated_name || leaveType.name]))
}

function errorResponse (error) {
  const status = error instanceof FactorialError ? error.status : 500
  return new JSONResponse({ code: status, status: 'Factorial Error', message: error.message }, { status })
}

function missingToken () {
  return new JSONResponse({ code: 400, status: 'Bad Request', message: 'Missing Factorial auth header' }, { status: 400 })
}

export async function onRequestGet ({ request }) {
  const accessToken = request.headers.get('x-factorial-access-token')
  if (!accessToken) { return missingToken() }

  const url = new URL(request.url)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  if (!DATE_PATTERN.test(from || '') || !DATE_PATTERN.test(to || '')) {
    return new JSONResponse({ code: 400, status: 'Bad Request', message: 'from and to must be YYYY-MM-DD' }, { status: 400 })
  }

  try {
    const client = factorialClient(accessToken)
    const employeeId = await getEmployeeId(client)
    const leaveTypeNames = await listLeaveTypeNames(client, employeeId, from)
    const leaves = await listLeaves(client, employeeId, from, to, leaveTypeNames)
    console.info(`[factorial-leaves] list ${from}..${to}: ${leaves.length} leaves`)
    return new JSONResponse({ data: { leaves } })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function onRequestPost ({ request }) {
  const accessToken = request.headers.get('x-factorial-access-token')
  if (!accessToken) { return missingToken() }

  const { date, leaveTypeId, hours = FACTORIAL_CHECK_IN_FULL_DAY_HOURS } = await request.json()
  // Only remote types can be created: the employee cannot delete a leave (permissions.delete: false).
  if (!DATE_PATTERN.test(date || '') || !isFactorialRemoteLeaveTypeId(leaveTypeId) || !isFactorialCheckInHours(hours)) {
    return new JSONResponse({ code: 400, status: 'Bad Request', message: 'Invalid date, leave type or hours' }, { status: 400 })
  }
  const isFullDay = hours === FACTORIAL_CHECK_IN_FULL_DAY_HOURS

  try {
    const client = factorialClient(accessToken)
    const employeeId = await getEmployeeId(client)

    const existing = await listLeaves(client, employeeId, date, date)
    if (existing.some(leave => leave.approved !== false)) {
      console.info(`[factorial-leaves] create ${date} skipped: day already has a leave`)
      return new JSONResponse({ code: 409, status: 'Conflict', message: 'The day already has a Factorial leave' }, { status: 409 })
    }

    const created = await client.call('POST', '/timeoff/leaves', {
      employee_id: employeeId,
      leave_type_id: String(leaveTypeId),
      start_on: date,
      finish_on: date,
      // A full day keeps the plain day request: hourly amounts may be refused by day-based leave types.
      ...(isFullDay ? {} : { hours_amount_in_cents: hours * 100 })
    })
    console.info(`[factorial-leaves] create ${date} type ${leaveTypeId} ${isFullDay ? 'full day' : `${hours}h`} ok`)
    return new JSONResponse({ data: normalizeLeave(created.data ?? created) }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}
