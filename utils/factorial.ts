import { useUserStore } from '~/stores/user'
import { connectOAuth, ensureOAuth, refreshOAuthToken, type OAuthProviderConfig } from '~/utils/oauthPopup'

export interface FactorialProfile {
  employeeId: string | null
  companyId: string | null
  fullName: string | null
}

export interface FactorialLeave {
  id: string
  leaveTypeId: string
  leaveTypeName: string | null
  startOn: string
  finishOn: string
  halfDay: string | null
  hours: number | null
  approved: boolean | null
}

export interface FactorialLeavesRange {
  leaves: FactorialLeave[]
}

function getFactorialConfig(): OAuthProviderConfig {
  const userStore = useUserStore()
  return {
    name: 'Factorial',
    callbackType: 'factorial-oauth-callback',
    // Endpoints advertised by mcp.factorialhr.com for clients registered through its DCR
    authorizeUrl: 'https://api.factorialhr.com/oauth/authorize',
    scopes: 'employees time_off',
    clientIdKey: 'factorialClientId',
    redirectPath: '/factorial-callback.html',
    tokenEndpoint: 'factorial-token',
    activityEndpoint: 'factorial-me',
    stateParam: 'factorial-auth',
    setAuth: (data) => {
      userStore.setFactorialAuth({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
      })
    },
    clearAuth: () => userStore.clearFactorialAuth(),
    getAccessToken: () => userStore.factorial?.accessToken,
    getRefreshToken: () => userStore.factorial?.refreshToken,
    isTokenValid: () => userStore.isFactorialTokenValid,
    isRefreshable: () => userStore.isFactorialRefreshable,
    getActivityHeaders: (accessToken) => ({
      'x-factorial-access-token': accessToken,
    }),
  }
}

export function describeFactorialLeave(leave: FactorialLeave, translate: (key: string) => string): string {
  const name = leave.leaveTypeName || translate('factorial.unknown_type')
  return leave.approved === null ? `${name} (${translate('factorial.pending')})` : name
}

function errorStatus(error: any): number | undefined {
  return error?.status ?? error?.response?.status
}

function isRejectedGrant(error: any): boolean {
  return [400, 401].includes(errorStatus(error) ?? 0)
}

// Factorial is opt-in per environment: without a registered client id the UI stays hidden.
export function isFactorialConfigured(): boolean {
  return !!useRuntimeConfig().public.factorialClientId
}

export function isFactorialConnected(): boolean {
  const config = getFactorialConfig()
  return config.isTokenValid() || config.isRefreshable()
}

/**
 * Runs a Factorial request with a valid token. Interactive mode may open the OAuth popup
 * (only call it from a click); non-interactive mode only refreshes silently and throws
 * FactorialNotConnectedError when a login is needed.
 */
async function withFactorialAuth<T>(request: (headers: Record<string, string>) => Promise<T>, interactive: boolean): Promise<T> {
  const config = getFactorialConfig()
  const headers = () => config.getActivityHeaders(config.getAccessToken()!)

  if (interactive) {
    await ensureOAuth(config)
  } else if (!config.isTokenValid()) {
    if (!config.isRefreshable()) { throw new FactorialNotConnectedError() }
    try {
      await refreshOAuthToken(config)
    } catch (error) {
      // Only a rejected grant ends the login: a network or server hiccup must not wipe the refresh token.
      if (!isRejectedGrant(error)) {
        console.warn('[factorial] silent token refresh failed, keeping the login', errorStatus(error) ?? 'network')
        throw error
      }
      console.warn('[factorial] refresh token rejected, login required')
      config.clearAuth()
      throw new FactorialNotConnectedError()
    }
  }

  try {
    return await request(headers())
  } catch (error) {
    if (errorStatus(error) !== 401) { throw error }
    config.clearAuth()
    if (!interactive) { throw new FactorialNotConnectedError() }
    await connectOAuth(config)
    return await request(headers())
  }
}

export class FactorialNotConnectedError extends Error {
  constructor() {
    super('Factorial non collegato')
    this.name = 'FactorialNotConnectedError'
  }
}

export async function getFactorialProfile(): Promise<FactorialProfile> {
  const api = useApi()
  return withFactorialAuth(async (headers) => {
    const response = await api.$get<{ data: FactorialProfile }>('factorial-me', { headers })
    return response.data
  }, true)
}

export async function getFactorialLeaves(from: string, to: string, { interactive }: { interactive: boolean }): Promise<FactorialLeavesRange> {
  const api = useApi()
  return withFactorialAuth(async (headers) => {
    const response = await api.$get<{ data: FactorialLeavesRange }>('factorial-leaves', { params: { from, to }, headers })
    return response.data
  }, interactive)
}

export async function createFactorialRemoteLeave(date: string, leaveTypeId: string, hours: number): Promise<FactorialLeave> {
  const api = useApi()
  const response = await withFactorialAuth(
    headers => api.$post<{ data: FactorialLeave }>('factorial-leaves', { date, leaveTypeId, hours }, { headers }),
    true,
  )
  return response.data
}
