import { JSONResponse } from '../utils/response'

// Client registered via Factorial's Dynamic Client Registration (the one its MCP server uses),
// so the token endpoint is the one advertised by mcp.factorialhr.com, not id.factorialhr.com.
const FACTORIAL_TOKEN_URL = 'https://api.factorialhr.com/oauth/token'

export async function onRequestPost ({ request, env }) {
  const body = await request.json()
  const isRefresh = body.grant_type === 'refresh_token'

  const params = isRefresh
    ? { grant_type: 'refresh_token', refresh_token: body.refresh_token }
    : {
        grant_type: 'authorization_code',
        code: body.code,
        redirect_uri: body.redirectUri,
        code_verifier: body.codeVerifier
      }

  if (Object.values(params).some(value => !value)) {
    return new JSONResponse({
      code: 400,
      status: 'Bad Request',
      message: isRefresh ? 'Missing refresh_token' : 'Missing code, codeVerifier, or redirectUri'
    }, { status: 400 })
  }

  console.info(`[factorial-token] ${params.grant_type} start`)

  const tokenResponse = await fetch(FACTORIAL_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      Authorization: `Basic ${btoa(`${env.FACTORIAL_CLIENT_ID}:${env.FACTORIAL_CLIENT_SECRET}`)}`
    },
    body: new URLSearchParams(params)
  })

  if (!tokenResponse.ok) {
    const errorBody = await tokenResponse.text()
    console.warn(`[factorial-token] ${params.grant_type} failed with ${tokenResponse.status}`)
    return new JSONResponse({
      code: tokenResponse.status,
      status: isRefresh ? 'Token Refresh Error' : 'Token Exchange Error',
      message: errorBody
    }, { status: tokenResponse.status })
  }

  const tokenData = await tokenResponse.json()
  console.info(`[factorial-token] ${params.grant_type} ok`)

  return new JSONResponse({
    data: {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_in: tokenData.expires_in
    }
  })
}
