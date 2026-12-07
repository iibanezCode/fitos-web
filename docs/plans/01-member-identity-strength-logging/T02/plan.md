# T02 / fitos-web: Identity and password recovery

## Audit and boundaries

Proposal revision eaa9178 assigns AUT-001, 003, 005, 007, 013, 014 and 015. Web base 94f63d4 includes the integrated T01 shell: `app/app/layout.tsx` renders `Shell` without a session check; `/app/*` are stubs. `app/design` provides tokens; the Vitest jsdom suite and Dockerfile build/typecheck are already present. The browser reaches `/api` through Caddy in the shared Compose stack; `next.config.ts` has no rewrite. API contract `auth-api` at docs commit 2342f8e documents the actual backend's request-origin and logout CSRF checks and the mail routes. Backend T02 is integrated at 6d5243c; T09/backend will re-accredit it to this contract. The task adds no persisted web data and never reads the HttpOnly session cookie.

The design gate NAV-R04 requires accepted concepts at 390 and 1280 in light and dark, with empty/loading/error/saved states and recorded deviations. The owner accepted the visual bases for access, verification and recovery on 2026-12-07. They were published separately in fitos-docs commit 226835a: `docs/design/concepts/01/identidad-acceso.html` and `identidad-recuperacion.html`, registered in `DESIGN.md` and documented with deviations in the concepts README. Those four docs artifacts are immutable plan inputs at that commit, not implementation work in the web task. The web implementer reads them before coding. Review controls show each state, theme and screen. The existing T01 automated design gate checks nine earlier local concepts; it is regression coverage, not proof of acceptance or verification of these docs concepts. Delivery reviews the resulting screens visually and manually.

## Decisions and impact

All copy is Spanish. Public routes are `/login`, `/registro`, `/verify-email`, `/forgot-password` and `/reset-password`. Email links must match the backend. Requests use browser same-origin `/api/auth`, credentials same-origin, JSON and no cache. Browser origin is forwarded by Caddy; do not set an Origin header manually. The API client maps errors without exposing sensitive data. It reads only `fitos_csrf` and adds `X-CSRF-Token` on authenticated logout. Display generic confirmation for any forgot/register email. Verification links contain single-use tokens: capture once, remove from visible URL using replaceState after capturing, never log or persist, and deduplicate requests under React Strict Mode while permitting distinct tokens. Missing/used/expired verify links offer resend with email and server cooldown. Reset links capture and remove the token but submit only when the user enters a new password. Missing/expired/used reset tokens offer a fresh forgot flow. Server password errors are field-associated; send an 11-character register password to the server so AUT-003 exercises its 422.

Protect `/app` at the layout boundary: while `/me` is pending or unavailable hide shell and children, 401 goes to `/login` with a safe same-origin local return path, 200 shows shell, failures provide retry. After login use a validated path or `/app/hoy` as the temporary T02 destination; T03 implements onboarding. Logout is an accessible shell control and sends the CSRF pair; only after success clear in-memory state and navigate to login. Browser/backend authorization remains authoritative. Avoid state persistence in localStorage. Auth screens live outside the member shell. Error and loading states must retain entered data where safe and prevent duplicate submissions. Do not put secret tokens in error messages or telemetry.

Regression: existing T01 NAV-001..006 and NAV-010 tests and SYS health checks remain intact; guard mocks must not weaken shell tests. Use Dockerfile to check build and typecheck, and run the declared isolated default suite. The task contribution tests below are separate from delivery: Compose, real Mailpit, actual browser cookies, responsive, keyboard and manual product points are verified at delivery. Tests with mocked fetch do not claim to verify backend account creation, session revocation, actual email delivery, cookie flags or CSRF origin behavior.

## Verification parts

- AUT-001: `tests/aut.test.ts::a_new_email_gets_the_check_your_email_response` submits and asserts request, 202 and check-email. Producer proves creation and Mailpit.
- AUT-003: `tests/register.test.tsx::short_password_shows_server_error` submits 11 characters, mocks 422 and checks the associated error; producer proves no account.
- AUT-005: `tests/verify.test.tsx::expired_verification_offers_resend` receives 410, shows resend and exercises it; producer proves token expiry and use.
- AUT-007: `tests/aut.test.ts::a_verified_member_signs_in` sends credentials, handles 200 and verifies subsequent `/me`-guard navigation. Producer and delivery prove cookie attributes.
- AUT-013: `tests/recovery.test.tsx::forgot_password_shows_generic_confirmation` asserts request and identical neutral UI for 202, without suggesting account existence; producer compares accounts.
- AUT-014: `tests/recovery.test.tsx::reset_password_accepts_valid_token` asserts token and password POST, 200 confirmation and sign-in affordance. Producer proves changed password and session revocation.
- AUT-015: `tests/recovery.test.tsx::used_reset_link_offers_recovery` asserts 410 error and new-link route; producer proves single use.

Use the exact frozen JUnit classnames and names for AUT-001 and AUT-007; `tests/aut.test.ts` uses `React.createElement` rather than JSX. Inspect JUnit output for exact names, and ensure the task and phase links pass in the isolated DSDD run.

## Phase client

Create typed calls for register, verify, resend, login, logout, me, forgot and reset. Parse 204 without JSON; preserve retry_after_s; map known errors and network failures. Include credentials, sensible JSON handling and CSRF header only when logging out; test header extraction, origin assumptions, 204, envelopes and transport errors. Never read or log session cookie or token URLs.

## Phase registration

Implement accessible registration and check-email, verification with token deduplication and recovery with server cooldown; tests cover loading, failures, duplicate effects, 410, resend 202/429 and countdown cleanup. `AuthFrame` and `auth.css` provide shared responsive layout. Tests/aut.test.ts initially holds AUT-001 and is extended in session phase; this shared file makes session depend on registration. Follow the accepted and pinned access and verification concepts.

## Phase recovery

Create forgot form, generic check-email response, reset form, success, password-too-short, missing/expired/used token and retry. Never distinguish existing from unknown email. Remove tokens from browser history after capture, prevent duplicate submissions, and expose field errors accessibly. Tests cover each assigned case as well as network and malformed-token states. The accepted and pinned recovery concept is an input to implementation.

## Phase session

Create login, safe redirect, retryable guard and visible logout control within the existing shell, retaining tab memory, breakpoints and focused flows. Tests exercise correct and wrong credentials, unverified and rate-limit states, safe return destinations, guard pending/401/200/error, logout CSRF and navigation. `tests/aut.test.ts` extends the registration phase file with exact AUT-007 test.

## Phase accessibility

Test semantic labels, errors and live statuses, disabled pending controls, keyboard-operable controls and existing design/token gates. Verify separately against accepted 390/1280 light/dark concepts and check 768 layout. Automated DOM checks cannot certify contrast or visual approval. Record Docker build and typecheck as technical checks; manual flow in Compose and Mailpit belongs to delivery.
