# T03 / fitos-web: Onboarding and Ajustes screens

## Audit and boundaries

Proposal revision eaa9178 assigns ACC-001, 003, 007, 008, 009, 010 and 013 to this task. Base f06d9b4 holds the integrated T01 shell and the T02 identity screens. `app/auth/SessionGuard.tsx` calls `auth.me()` on every route change and renders children on any 200; it ignores `onboarded`. `app/app/ajustes/page.tsx` is a stub (`<h1>Ajustes</h1>`) and no `/app/bienvenida` route exists. `app/shell/TopBar.tsx` already links the avatar to `/app/ajustes`, and `titleForPath` already maps every `/app/ajustes/*` to "Ajustes". `app/auth/api.ts` is auth-only: `call()` hits `/api/auth/`, and its CSRF header is sent only for logout. Caddy forwards every `/api/*` to the backend, so `/api/me/*` needs no rewrite.

The producer is fitos-backend T03, which is planned but not implemented. This task consumes the `profile-api` contract at revision b8d757e and the `auth-api` contract at 2342f8e (`GET /api/auth/me` returns `{id, email, display_name | null, onboarded}`). Web tests therefore mock `fetch` or the client module. They prove the request shape and the UI behavior, never the backend's persistence, session revocation or CSRF enforcement; those belong to the backend suite and to delivery.

The task adds no persisted web data. Theme and units live in the profile on the server. Nothing is written to `localStorage`, consistent with T02. Every phase therefore declares `changes_data: false`.

Design inputs are the accepted local concepts `concept-02.html` (onboarding, "Bienvenida") and `concept-09.html` (Ajustes) in `docs/design/concepts/01/` at 390 and 1280, light and dark, with empty, loading, error and saved states. They are pinned in the YAML as artifacts, and the implementer reads them first. The existing `every_concept_meets_the_design_gates` test checks only those local concepts; it is regression coverage, not verification of the new screens. Delivery reviews the screens visually and by hand, including contrast.

## Decisions and impact

**Routes.** Onboarding lives at `/app/bienvenida`, inside the shell and the session guard, matching the concept. Ajustes uses a route per section, as `DESIGN.md` and the IA require: `/app/ajustes` (menu), `/perfil`, `/preferencias`, `/seguridad` and `/datos`. Each subroute has its own heading and a back link to `/app/ajustes`.

**Sections not built here.** The IA also lists Profesionales, Privacidad social, Auditoría and Plan. Concept-09 draws them, but they belong to later proposes. The menu lists only the four sections of this task, so there are no dead links. This differs from the concept and is recorded here, not as a `DESIGN.md` deviation. Those later proposes add their entries.

**Guard and onboarding gate.** `SessionGuard` keeps its pending, 401 and retry behavior and stale-check protection, and stores the `Member` it received in a `MemberContext`. When `member.onboarded === false` and the path is not `/app/bienvenida`, it calls `router.replace('/app/bienvenida')` and renders nothing from the shell or children. When `onboarded === true` on `/app/bienvenida`, it replaces with `/app/hoy`. The comparison is strict, so a response without the field does not redirect. Logout stays reachable during onboarding because it is part of the shell.

The login destination stays `safeReturn` → `/app/hoy`, and the guard then forwards to onboarding. The existing session tests fixture `onboarded:false` and expect children at `/app/hoy`; that behavior is now intentionally different, so those fixtures change to `onboarded:true` and keep their test names. `guard_hides_shell_until_session_confirmed` is a T02 test link and must still pass. Alongside them come new tests for the redirect and the stale check. This is the main regression risk of the task.

**Onboarding.** One field, "Nombre visible". The input is trimmed and an empty name is not submitted. A 422 from the server shows an associated error and keeps the typed name; the server rule is ACC-002, which is backend. Save sends `PUT /api/me/profile {display_name, timezone, units: "kg"}`. The timezone comes from `Intl.DateTimeFormat().resolvedOptions().timeZone`. If it is empty, throws, or is not a valid IANA zone (checked by constructing `Intl.DateTimeFormat` with it), it falls back to `Europe/Madrid`. Theme and locale are server defaults (light, es-ES) and are not sent. After a 200 the client re-reads `/api/auth/me`, shows the "Todo listo" saved state, and navigates to `/app/hoy`. Loading disables the button and prevents double submission. A network failure keeps the typed name and offers retry, as in the concept.

**Account client.** `app/account/api.ts` is a typed same-origin client for `GET/PUT /api/me/profile`, `PUT /api/me/preferences`, `POST /api/me/password`, `GET /api/me/sessions` and `DELETE /api/me/sessions/{id}`. It uses `credentials: 'same-origin'` and `cache: 'no-store'`. It handles 204, preserves the HTTP status and the error code, and maps network failures. It never sets `Origin`. The `profile-api` contract is silent about CSRF on `/api/me`. The client sends `X-CSRF-Token` from the `fitos_csrf` cookie on mutating calls when the cookie exists. If backend T03 turns out to require or reject this, that is a contract finding for proposal review, not a client workaround. A 401 on any account call shows "Tu sesión ha caducado" with a link to `/login?next=` the current path; it never loops.

**Units.** `app/account/units.ts` offers `toKg(value, unit)` and `fromKg(kg, unit)`. The factor is 0.45359237 and `toKg` rounds to three decimals, so 45 lb becomes 20.412 kg. `formatWeight(kg, unit)` shows lb with at most one decimal and no trailing zero, so 20.412 kg reads "45 lb". `WeightField` is a controlled input in the member's unit that emits kilograms through `onChange`. It is the building block T07's logger will consume; the logger is not built here. `units` is presentation only, so everything the API receives stays in kg.

**Profile provider.** `ProfileProvider`, mounted under the guard in `app/app/layout.tsx`, loads `GET /api/me/profile` once and exposes `{profile, status, reload, update}`. `useUnits()` returns the unit or `null` while loading, so no consumer shows a unit that was not confirmed. A profile load failure shows a retry state in Ajustes and does not block the rest of the shell.

**Theme.** `tokens.css` switches to dark when `prefers-color-scheme: dark` unless `:root` carries the class `light` (`:root:not(.light)`), while `DESIGN.md` requires that the system preference never switches the theme and that light is the default. Without action, an OS in dark mode would show dark to a member who chose light. The plan therefore puts `className="light"` statically on `<html>` in `app/layout.tsx`, and `ProfileProvider` toggles `light`/`dark` on `document.documentElement` from the profile theme. `tokens.css` is not edited. Consequence: auth screens and the first paint are always light, and a dark member sees a short light flash on the next visit before the profile arrives. A server-rendered or stored theme would remove it, but that needs persistence or SSR cookies and is out of scope. Accepting the flash is a decision recorded here; delivery should note whether it is acceptable.

**Perfil.** Fields: display name, timezone, units (kg/lb) and a read-only "es-ES" locale. The timezone control offers `Intl.supportedValuesOf('timeZone')`, with the current value kept even if absent from the list. Pressing save when the timezone differs from the loaded one opens an accessible dialog (focus moved in, trapped and restored on close; Escape cancels) saying that weeks and dates will be recalculated, with "Confirmar y guardar" and "Cancelar". Nothing is sent until confirm. Saving only the name or units goes straight through. 422 and network errors keep the form. A saved state announces through a live region, and `ProfileProvider.update` refreshes units everywhere.

**Preferencias.** Theme as an explicit light/dark choice, saved with `PUT /api/me/preferences {theme}`. The provider applies the class from the profile it re-reads or from the 200 response, and shows a saved state. The read-only "Idioma" row says "Español" with the short note that more languages are planned. Notifications and reduced motion are in the IA but have no case or API in this propose, so they are not shown.

**Seguridad.** Password form with current password and new password (at least 12 characters, as in auth-api, validated by the server as well). `POST /api/me/password` → 204 shows success, clears the fields, keeps the current session (no redirect, no logout) and reloads the session list. `403 wrong_current_password` shows a field error, keeps the form and changes nothing. `422` shows the length message. Below it, the list from `GET /api/me/sessions` with device and creation date, the current one marked "Esta sesión" and without an end action, and "Cerrar sesión" on each other row calling `DELETE /api/me/sessions/{id}` and reloading. A 404 means it already ended: the list reloads with a short note. Ending the current session remains the shell's "Cerrar sesión".

**Datos y privacidad.** Static entries: Exportar mis datos, Eliminar mi cuenta, Auditoría and Resumen de privacidad. None exists in this propose, so each says "Todavía no disponible" and has no active control (`aria-disabled`, no link). ACC-013 requires honesty and prevails over `DESIGN.md`'s remark that export is "always shown as available", which concerns plan gating (never behind a plan or support request), not that the feature already works. The Open Food Facts attribution belongs to nutrition (propose 10) and is not included.

**Regression and technical checks.** The existing tests for T01 (NAV-001..006, NAV-010) and T02 (AUT-007 guard and login), the SYS-003 and SYS-004 health checks, `tokens.test.ts` and `design-gates.test.ts` must stay green. Docker build and typecheck are recorded as technical checks. The real flows in Compose (onboarding, theme persistence across visits, password change with two real sessions, timezone dialog, Datos y privacidad wording) are manual and belong to delivery.

## Verification parts

Frozen JUnit classnames and names come from the proposal for the three `tests/acc.test.ts` links. The other four names are chosen here and are the task's own automated contribution for cases whose product validation is manual.

- **ACC-001:** `tests/onboarding.test.tsx::saving_the_display_name_opens_hoy` renders the guard with a non-onboarded member on `/app/bienvenida`, saves a name against a mocked 200, asserts the PUT body, that `/api/auth/me` is re-read as onboarded and that the router goes to `/app/hoy`. The backend suite proves that `me` really reports `onboarded: true`; the browser flow is manual.
- **ACC-003:** `tests/acc.test.ts::a_missing_or_invalid_browser_zone_falls_back_to_madrid` runs onboarding with `Intl` reporting an empty zone, a non-IANA string and a throwing resolver, and asserts the saved timezone is `Europe/Madrid` in each; a valid zone is sent unchanged.
- **ACC-007:** `tests/acc.test.ts::pounds_are_shown_and_kilograms_stored` renders `WeightField` for an lb member, types 45, asserts that `onChange` receives about 20.41 (to two decimals) and that the screen shows 45 lb. It does not claim that a logger exists or that a set was stored; that arrives with T07.
- **ACC-008:** `tests/profile.test.tsx::timezone_change_asks_confirmation_before_saving` changes the timezone and presses save, asserts the dialog with the recalculation wording and that no PUT was made, then cancels (no PUT) and confirms (one PUT). Real appearance and focus feel are manual.
- **ACC-009:** `tests/preferences.test.tsx::dark_theme_choice_is_saved_and_applied` picks dark, asserts the PUT body, the `dark` class on the root and, on a fresh provider mounted with a profile of `theme: "dark"`, that the class is applied. The backend suite proves the server returns dark; the next-visit behavior across real sessions is manual.
- **ACC-010:** `tests/acc.test.ts::changing_the_password_revokes_the_other_sessions` is the web side of the contract case. It submits the change, asserts the POST body, the 204 success state, no redirect to login, the current session still shown and the refreshed list holding only this session. The backend test proves the second session answers 401.
- **ACC-013:** `tests/privacy.test.tsx::unavailable_entries_say_so` asserts that every entry shows the unavailable wording and has no enabled control. The visual check is manual.

`tests/acc.test.ts` is shared by foundation, onboarding and security, so those phases declare the dependency. The implementer inspects the JUnit output for the exact names and checks that every task and phase link passes in the isolated DSDD run.

## Phase foundation

Create `app/account/api.ts` (typed `/api/me` calls, 204 handling, status and code preserved, CSRF header on mutations when the cookie exists, 401 mapping and Spanish messages), `app/account/units.ts` and `app/account/WeightField.tsx`, and `ProfileProvider.tsx` with `useProfile` and `useUnits`. Add `className="light"` to `<html>` in `app/layout.tsx` and mount the provider under the guard in `app/app/layout.tsx`. Tests in `tests/account-api.test.ts` cover each route's method, path and body, 204, 401/403/404/422 envelopes, network failure and the CSRF header. `tests/acc.test.ts` starts here with the ACC-007 test, plus conversion round trips such as 20.41 kg → 45 lb and kg passing through unchanged.

## Phase onboarding

Edit `SessionGuard` to keep a member context, redirect non-onboarded members and forward onboarded ones away from `/app/bienvenida`, preserving stale-check protection. Add `app/account/timezone.ts` (zone detection and fallback), `app/account/Onboarding.tsx` and `app/app/bienvenida/page.tsx`, and a "Bienvenida" title in `destinations.ts` (`titleForPath`). Update `tests/session.test.tsx` fixtures to `onboarded:true` without renaming tests, and add tests for redirect, strict comparison, the reverse redirect and stale checks. `tests/nav.test.ts` gets a title case for `/app/bienvenida`. Tests cover the blank name, a 422, network failure with the typed name kept, double submission and the ACC-003 fallbacks.

## Phase settings-shell

Create the Ajustes menu (`page.tsx`) listing only Perfil, Preferencias, Seguridad y sesiones and Datos y privacidad, a `SettingsFrame` with heading, back link and a live saved region, a nested `layout.tsx`, and the shared `account.css` using semantic tokens only. Test that the menu shows exactly the four built sections with their hrefs, and that a profile load error shows the retry state without breaking navigation.

## Phase profile

Create `ProfileForm` and `app/app/ajustes/perfil/page.tsx` as described above. Tests cover loading, prefilled values, the read-only locale, the ACC-008 dialog (cancel and confirm, focus handling, Escape), name-only and unit-only saves skipping the dialog, 422 and network errors, and that the units change reaches `useUnits`.

## Phase preferences

Create `Preferences` and the `preferencias` page with the light/dark choice, the saved state, the read-only Idioma row and failure handling that keeps the previous theme if the PUT fails. Tests cover the ACC-009 flow, the provider applying a stored dark theme and a failed save leaving the root class unchanged.

## Phase security

Create `Security` and the `seguridad` page with the password form and session list. Tests cover the ACC-010 flow in `tests/acc.test.ts`, and in `tests/security.test.tsx` the wrong current password, the 422 length error, ending another session, the 404 case, no end action on the current row and double-submit prevention. Fields are cleared after success and never logged.

## Phase privacy

Create `DataPrivacy` and the `datos` page. The test asserts the unavailable wording and the absence of enabled controls for each entry, and that no entry links to a route that does not exist.

## Phase accessibility

Add `tests/settings-a11y.test.tsx` for semantic labels, errors tied to fields, live statuses, disabled pending controls, dialog focus trap and restore, and keyboard operation across onboarding and the four sections. Re-run `design-gates`, `tokens` and `shell` tests. Automated DOM checks cannot certify contrast, 200% zoom or visual approval; delivery verifies the 390 and 1280 light and dark screens against the pinned concepts and checks 768. Record Docker build and typecheck as technical checks.
