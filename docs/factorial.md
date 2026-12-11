# Factorial integration notes

Work in progress, captured 2026-11-23 from the Factorial web app. Wethod may drop leave and work location in the long term, so daily location (and later ferie/permessi) moves to Factorial.

## How Caffeina uses Factorial

- Working from home is a time-off request ("richiedi giustificativo") of type **WFH**, not a clock-in.
- No clock-in shifts were found for Oct–Nov 2026. Whether office days create a shift is still to be checked after the first clock-in.

## Leave types

| Id | Name | Approval | Half days | Notes |
|---|---|---|---|---|
| `2884544` | WFH | no (auto-approved) | no | daily smart working |
| `2884557` | Fuori sede | no | no | |
| `2967739` | Telelavoro | no | yes | |
| `825103` | Ferie | yes | yes | accrues |
| `2883065` | Permessi (PAR) | yes | yes | accrues |
| `2894023` | Chiusura aziendale | no | yes | accrues; company closure days |
| `2883089` | Permesso Retribuito | yes | yes | |
| `825105` | Malattia | no | yes | |

Full list: `GET /leave_types`.

## Workplaces (`GET /locations`)

| Id | Name | Main |
|---|---|---|
| `132109` | Parma | yes |
| `132520` | Milano | |
| `132521` | Roma | |
| `132673` | Remote | |

The employee record (`GET /employees/{id}`) has a `location_id` default workplace.

## Internal API (web app)

Host `https://api.factorialhr.com`, cookie session from `app.factorialhr.com` (`_factorial_id` session JWT of ~15 min with `cid`/`eid` claims, `_factorial_id_refresh`). Behind a Cloudflare bot challenge (`cf_clearance`). The web app sends `x-factorial-origin: web`.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/leaves` | create a leave: `employee_id`, `leave_type_id`, `start_on`, `finish_on` (YYYY-MM-DD), `half_day`, `description` |
| `GET` | `/leaves?employee_id=&terminated=true&from=YYYY-MM-DD&include_all_pending_approvals=true` | list leaves (includes pending; `approved` flag) |
| `GET` | `/leave_types` | company leave types |
| `GET` | `/allowance_stats/{employee_id}/{allowance_id}/{date}` | balance for an allowance |
| `GET` | `/timeoff/blocked_periods?employee_id=&start_on=&finish_on=` | blocked periods |
| `GET` | `/attendance/shifts?employee_id=&year=&month=` | clock-in shifts |
| `GET` | `/locations` | workplaces |
| `GET` | `/employees/{id}` | employee record |

A created WFH leave came back with `permissions.delete: false`: the employee may not be able to cancel it.

## Progethod login (current)

- Client self-registered on 2026-11-24 via Dynamic Client Registration: `POST https://mcp.factorialhr.com/oauth/register` (`client_name: Progethod`, scopes `employees time_off`, `client_secret_basic`, secret does not expire). Credentials in `.env` as `FACTORIAL_CLIENT_ID` / `FACTORIAL_CLIENT_SECRET`.
- Only `http://localhost:3000/factorial-callback.html` was accepted as redirect URI; `https://progethod.caffeina.io/...` (not deployed yet, 404) was dropped from the same request.
- Production client registered 2026-11-25 with only `https://progethod.caffeina.io/factorial-callback.html` (kept; Pages 308-redirects it to `/factorial-callback` with the query intact). One client per environment: the localhost one stays in `.env`, the production one lives in Cloudflare Pages env vars (`FACTORIAL_CLIENT_ID` must also be set at build time, since it is baked into `runtimeConfig.public`).
- 2026-11-25 test: a registration with only `https://caffeina.com/` (returns 200) kept it, so DCR accepts public https redirect URIs. Still unknown whether the earlier drop was due to the 404 or to mixing localhost and https in one request. That test client is unused.
- Authorize `https://api.factorialhr.com/oauth/authorize`, token `https://api.factorialhr.com/oauth/token` (endpoints advertised by `https://mcp.factorialhr.com/.well-known/oauth-authorization-server`).
- Verified 2026-11-24: login + `api_public/credentials` return the user's profile (OK) with a DCR user token.
- Connection check: status menu → "Verifica Factorial" → `GET /api/factorial-me` → public `GET /api/2026-10-01/resources/api_public/credentials` (current user: `employee_id`, `full_name`).

## Remote work from Progethod

- Day header "Check-in" badge → modal with the three remote types from `shared/factorialRemoteLeaveTypes.js` (static: the employee-policy `leave_types?employee_id=&reference_date=` call did not return Telelavoro, so it is not used to filter), then `POST timeoff/leaves` for that single day. The modal also asks the hours (integer 1–8, default 8): a partial day adds `hours_amount_in_cents` (hundredths, 400 = 4h), a full day sends no hours, as the original day-only request did. Whether WFH (day-based, no half days) accepts an hourly amount is not verified yet — leaves cannot be deleted, so it was not tested live; a refusal surfaces as the Factorial error in the modal. That policy call is still used to name the week's leaves, since the leaves list may omit `leave_type_name`. The badge then reads "Checked-in" (green).
- Day state: `GET timeoff/leaves?employee_ids[]=&from=&to=&approved=true&include_pending=true` for the visible week, shown as a "Factorial" badge in the day header.
- Office days are not handled (QR clock-in on the shared device).

## Public API (documented)

Same data under `https://api.factorialhr.com/api/2026-10-01/resources/...` (`timeoff/leaves`, `timeoff/leave_types`, `attendance/shifts`, `locations/locations`). It needs an OAuth token (scopes `time_off`, `time_tracking`, `employees`, `company_locations`) or a company API key; the session cookie is rejected (CORS). Auth options still open: admin-created OAuth app, Dynamic Client Registration (as used by `mcp.factorialhr.com`), or reusing the session cookie via the extension.
