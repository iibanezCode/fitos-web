# T02 fitos-web: Identity screens

## Audit

Pinned web base `94f63d4bb3763fdf63fe2f474bbf08e718050e69` includes T01 (`4cfd33c`, tested `cd7f743`); proposal revision is `634e004`. `app/app/layout.tsx` wraps the `/app` tree in `Shell` without a session check; `/app/hoy`, `/app/entreno`, `/app/progreso` and `/app/ajustes` are placeholders. `app/page.tsx` is the backend health landing page. There are no auth screens or auth client. `app/design` supplies semantic tokens and `app/shell` supplies navigation. Vitest uses jsdom and Testing Library; T01 tests use top-level underscore-separated names and file paths as JUnit classnames. T01's auth concept is `docs/design/concepts/01/concept-01.html` in its manifest; its automated gate checks structural metadata and states, not product owner acceptance or rendered accessibility.

The shared docs' accepted mobile concepts are `Main.dc.html` (sign in), `auth-registro.dc.html` and `auth-correo.dc.html` (including resend). Their README explicitly says forgot/reset and desktop/tablet concepts are not covered. The accepted login concept links “forgot password” to the email concept, but that is not an accepted forgot/reset flow. Verification success/expired states are not explicitly identified as accepted screens. NAV-010 requires an accepted concept for each new screen. Confirm that verification can be treated as states of the accepted email concept; otherwise obtain an accepted concept before implementing that screen. T01's concept manifest alone does not establish that acceptance. Check responsive and dark adaptations at delivery.

Backend develop `6d5243c` implements the routes in `app/auth`; frozen contract is `auth-api` at `b8d757e`. Compose routes `/api/*` to backend through Caddy, the rest to Next. Contrary to the brief's proxy premise, current `next.config.ts` only sets `output: standalone`; `FITOS_API_URL` is used by the home server health fetch, not a rewrite. The normal browser entry is Caddy at `http://localhost:8080`.

## Decisions

1. React controlled forms and native HTML validation, existing dependencies only. Send an 11-character registration password to the backend so AUT-003 exercises its 422, while showing the 12-character guidance; do not rely on `minLength` to block that submission. Preserve generic registration and resend responses.
2. A typed client uses same-origin browser `fetch('/api/auth/...')`, JSON, `credentials: 'same-origin'`, no caching, a bounded mapping of error codes and a generic network/unexpected-error state. Same-origin browser POST supplies Origin; backend also accepts an allowed Referer fallback. Do not synthesize Origin in browser code. Caddy proxies in Compose. Direct Next access lacks `/api` routing; add a Next rewrite only if a supported non-Caddy deployment needs it, with Origin, cookies and Set-Cookie preserved, and separately verify it. No rewrite is planned now.
3. For logout, read only the JS-readable `fitos_csrf` cookie and send `X-CSRF-Token`; never read the HttpOnly `fitos_session`. Authenticated logout requires both matching values. Expose a tested client function; an actual logout control belongs to later settings work. Pre-session POSTs need allowed Origin, not this header.
4. Keep member state in memory only. On each protected layout mount, GET `/me` with credentials; hold children and shell while pending, render them only on 200, redirect 401 to `/login` with a safe local return path, and show retry on network/other errors rather than treating outages as logout. Avoid open redirects and recheck when revisiting. This is a UI guard, not authorization; backend remains authoritative. After login use a validated local return path or `/app/hoy`; defer onboarding routing to T03. **Confirm** this temporary destination.
5. `/registro` hosts registration and its check-email state; retain email only in component memory. `/verify-email?token=...` consumes the token via POST once per navigation, handles missing token and 410 with an email input and resend action, then removes the token from the visible URL using history replacement without losing it before use. Prevent duplicate single-use requests on React remounts and do not log or persist the token. Valid verification gives a sign-in link; resend cooldown uses server `retry_after_s`, a timer, cleanup and retry. Direct email links cannot assume registration state. **Confirm** verification states as covered by the accepted email concept or accept a dedicated concept before implementation.
6. `/reset-password?token=...` is the backend's real email link, but no forgot/reset concept exists. Implementing either screen would violate NAV-010; both screens and a functional forgot link are deferred until a concept is accepted and scope is reviewed. Do not present a dead link as working. The reset email route will therefore remain unserved in this task; record this gap for product owner resolution, not as a completed flow. **Confirm** deferral or arrange an accepted design and scope decision.
7. Use existing design tokens and accepted access concepts; Spanish (`es-ES`) copy, semantic labels, autocomplete, visible keyboard focus, 44px targets, adequate contrast in light/dark, accessible error associations and live status, responsive 390/768/1280 layouts. Manual review must establish WCAG AA and visual/tactile behavior; DOM tests alone cannot certify it. Confirm adaptations beyond accepted mobile concepts.

## Impact

New public routes `/login`, `/registro`, `/verify-email`; auth client and components live under `app/auth`. `app/app/layout.tsx` adds the session guard around the existing shell. No database or persisted web data changes; the backend owns cookies and identity data. No edits to shell navigation, health page, infrastructure, shared contract or accepted design artifacts are planned. Login may receive a rotated opaque cookie on later `/me` calls; browser handling remains automatic.

## Regression

Run T01 NAV-001, NAV-002, NAV-003, NAV-004, NAV-005, NAV-006 and NAV-010 tests, plus SYS-003 and SYS-004 health behavior. Preserve shell breakpoints, tab stack/scroll, URL segments, focused flow and design tokens. Guard tests must mock `/me` without weakening existing shell tests. T01's existing design gate continues unchanged; it does not prove a new verification state has an accepted concept.

## Verification parts

| Case | Web automated contribution | Boundary |
| --- | --- | --- |
| AUT-001 | `tests/aut.test.ts`: `a_new_email_gets_the_check_your_email_response` submits 12 characters, asserts request and 202 check-email UI. | Backend suite owns account creation and single email in Mailpit. |
| AUT-003 | `tests/auth-register.test.tsx`: `AUT-003_short_password_shows_server_error` submits 11 characters, mocks 422 `password_too_short`, asserts accessible field error. | Backend proves no account; real web 422/error is also checked manually in delivery. |
| AUT-005 | `tests/auth-verify.test.tsx`: `AUT-005_expired_link_offers_resend` opens token route, mocks 410 and exercises email/resend affordance. | Backend proves expiry/single use; manual delivery checks actual expired/used links. |
| AUT-007 | `tests/aut.test.ts`: `a_verified_member_signs_in` submits credentials, mocks 200 member, checks navigation and subsequent `/me` session behavior. | Backend proves HttpOnly/SameSite cookie; jsdom mock cannot prove browser cookie flags. |

Use top-level `test` names exactly as linked, without `describe` prefixes; confirm actual JUnit classname and name from `npx vitest run --reporter=junit --outputFile=artifacts/web-tests.xml`. Run the declared default suite (clean install via manifest). Technical checks: Dockerfile build stage runs `npm run build` and `npm run typecheck`; record both separately. Delivery: in shared Compose via Caddy, register with a fresh address, inspect Mailpit, open verification link, sign in, revisit protected routes, test short password, expired/reused link and resend cooldown; inspect responsive, themes, keyboard and accessibility. Manual checks do not replace automated task links.

## Findings

Record through the finding workflow later; this plan follows the implemented backend now, subject to proposal/contract review, rather than waiting silently for a contract amendment:

- All auth POSTs enforce allowed Origin (or allowed Referer fallback); a missing/disallowed source yields 403 `csrf_failed`. Browser same-origin POSTs carry Origin; any future server proxy must forward it. Frozen contract omits this.
- Valid-session logout additionally requires `X-CSRF-Token` matching readable `fitos_csrf`; login sets it. Missing/mismatched values yield 403 `csrf_failed`; other auth POSTs use the source check only. Contract lists no logout error.
- Malformed bodies yield 422 `invalid_request`; short passwords yield 422 `password_too_short`. Errors use `{"error":{"code":...}}`, with `retry_after_s` inside `error` for `resend_cooldown`. Handle `token_expired_or_used`, `invalid_credentials`, `email_unverified`, `rate_limited`, `csrf_failed`, `invalid_request`, `unauthenticated`, `not_found`, `method_not_allowed` and unknown/network failures safely.
- Mail links use `/verify-email?token=...` and `/reset-password?token=...` based on `FITOS_PUBLIC_URL`; these paths are not frozen in the contract. The first is planned; the second is a known blocked design/scope gap as described above.
- `fitos_session` is opaque, HttpOnly, SameSite=Lax and backend-rotated; `GET /me` returns `{id,email,display_name|null,onboarded}`. Do not read the cookie. Contract omits operational cookie name and rotation details.
- Current Next configuration has no API rewrite, despite the brief's assumption; Caddy handles the Compose route. The accepted concept set does not include forgot/reset or an explicit verification result, and desktop/tablet coverage needs confirmation.

## Phase client

Implement typed register, verify, resend, login, logout and me calls in `app/auth/api.ts` using the contract shapes and actual envelope. Test successful JSON and 204, transport/error fallback, `retry_after_s`, cookie extraction and CSRF header only for logout. Mock fetch; do not claim these mocks verify browser Origin or actual cookie attributes. No reset UI is implied by the API client.

## Phase register-verify

Build registration and check-email from accepted concepts, with semantic errors and pending states. Register returns the same check-email experience for existing and new accounts. `VerifyEmail` captures the URL token once, sends `{token}`, displays verified or expired/used, and offers resend with an email input when no prior email exists. Use request deduplication safe under Strict Mode and rerenders; ensure a fresh navigation with a different token still verifies. Test success, missing token, expired/used, resend 202, server cooldown and timer recovery, duplicate submission and failure states. Obtain the concept decision in Decisions 5 before building any unaccepted screen.

## Phase login-guard

Implement login from `Main.dc.html`: generic wrong-credentials error, unverified, rate-limit, CSRF and network states, with no account-existence disclosure beyond the backend contract. On success route safely and let `/me` establish member state. Wrap existing shell in the client guard; 401 redirects, pending and failures do not expose protected content, and successful checks retain all navigation. Test login, safe redirect, 401, 200 and retryable failure.

## Phase design-gates

Check labels, error associations, live status and keyboard-operable controls in `tests/auth-design.test.tsx`; run existing T01 design and token gates. Compare registration, check-email and login to accepted source concepts, and verify any verification concept acceptance separately; do not mark acceptance based on a DOM test. Delivery checks light/dark, contrast, responsive layouts and interaction in Compose with product owner review of adaptations.
