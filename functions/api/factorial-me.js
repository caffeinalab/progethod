import { JSONResponse } from '../utils/response'

const FACTORIAL_CREDENTIALS_URL = 'https://api.factorialhr.com/api/2026-10-01/resources/api_public/credentials'

// Proxied because Factorial's CORS rejects the Authorization header from non-Factorial origins.
export async function onRequestGet ({ request }) {
  const accessToken = request.headers.get('x-factorial-access-token')

  if (!accessToken) {
    return new JSONResponse({
      code: 400,
      status: 'Bad Request',
      message: 'Missing Factorial auth header'
    }, { status: 400 })
  }

  const response = await fetch(FACTORIAL_CREDENTIALS_URL, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
  })

  if (!response.ok) {
    console.warn(`[factorial-me] credentials failed with ${response.status}`)
    return new JSONResponse({
      code: response.status,
      status: 'Factorial Error',
      message: await response.text()
    }, { status: response.status })
  }

  const credential = (await response.json()).data?.[0]
  console.info('[factorial-me] credentials ok')

  return new JSONResponse({
    data: {
      employeeId: credential?.employee_id ?? null,
      companyId: credential?.company_id ?? null,
      fullName: credential?.full_name ?? null
    }
  })
}
