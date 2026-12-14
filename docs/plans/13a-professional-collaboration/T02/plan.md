# T02 fitos-web: Member consent section in Ajustes and the invitation and signup page

## Audit

Proposal `13a-professional-collaboration` assigns this task PRO-002, PRO-007, PRO-011, PRO-029 (contract cases, web side), PRO-030, PRO-031, PRO-032 (member consent section) and PRO-010 (invitation page). Test identity is fixed: classname `tests/pro.test.tsx` and the names of the frozen points. The pinned code has the Ajustes menu (`app/app/ajustes/page.tsx`, `app/account/*`), the shared UI layer (`app/ui`: Field, Checkbox, Card, ListRow, Callout, ConfirmDialog, Skeleton, EmptyState), the community client (`app/community/api.ts`) as the model of a typed client with CSRF, and `tests/pro.test.tsx` with the concept gate from T01. Frozen sources: `delta_PRO.md` (PRO-R02, R03, R04, R07, R08), `contracts/professional-api.md`, the accepted concepts 03 (consentimiento) and 04 (invitaciones) under `docs/design/concepts/13a/`.

## Decisions

1. Flag: the web learns that the module is on by probing `GET /api/collaboration/invitations`; the contract makes every route a safe `404 not_found` while the flag is off, so a 404 (or any failure) hides the Ajustes row and the section shows the existing not-found state. No new environment variable is read by the browser.
2. The member section lives at `/app/ajustes/colaboracion` (`Collaboration`), with the four cards of concept 03: invite form (email and three unchecked scope Checkboxes, inline error `Elige al menos un ámbito para compartir.`), Invitaciones (status chip in Spanish: Pendiente, Aceptada, Caducada, Retirada, Rechazada, with expiry `dd/mm/aaaa`, revoke on pending), Profesionales con acceso (relations, scope chips, Cambiar ámbitos sheet with PUT scopes, Retirar acceso ConfirmDialog saying the professional loses access at once and keeps no copy) and Registro de accesos (audit with Cargar más by cursor, no health values).
3. Dates in `dd/mm/aaaa` in the member profile time zone via a local format helper.
4. The invitation page is public at `/invitacion/[token]` (outside `/app` and `/pro`, so no session guard). It reads `GET /api/pro/invitations/by-token/{token}` and renders: valid (member name, scopes in plain Spanish, signup form with name, password and specialty, or the accept action for an existing professional account), expired, revoked, declined and accepted (closed state, no form), unknown token (not found) and different email (explicit link confirmation `Vincular y aceptar`, sending `link_account: true`). After signup the page offers the accept action; accepting needs the invitation id, which the by-token response of the frozen contract does not carry, so the page uses `id` when present and otherwise resolves it from `GET /api/pro/invitations` by member name and expiry; this gap is recorded as a finding for the backend.
5. Plain Spanish scope names: Entreno, Nutrición, Progreso, each with its one-line meaning from the contract. No scores, no chat, no health values in the audit.
6. Styling only through `app/ui` and a small `collaboration.css` of layout and tokens; the consistency lock and its empty exceptions list stay untouched.

## Impact and regression

New files under `app/collaboration`, two pages and one edit of the Ajustes menu (one row, only when the probe succeeds). Regression: ACC-001 (the Ajustes menu test with the probe failing keeps the four rows), SYS-003 and the design and consistency gate tests in the full suite.

## Persisted data

All phases declare `changes_data: false`: no storage or migration; the section reads and writes only through the professional API.

## Phase client

Vendor `contracts/professional-api.md` (revision 0153e45028cd06ca91dd3faa0d20187c9ac0e0d0, sha256 bf390a1efdedcfef7f2de47c1b7503ab80639bcd4cec34fb1096b2e24a1d6590) into `contracts/` and `contracts.lock`. Add `app/collaboration/api.ts` with the strict typed client (CSRF on writes, `CollaborationError` with code and status, validators for invitation, relation, event, lookup), `format.ts` (scope, status and event copy, dates) and `enabled.ts` (the flag probe hook).

## Phase member-section

Build `Collaboration`, `InviteForm`, `Invitations`, `Relations`, `Audit`, the stylesheet and the page, and add the conditional row to the Ajustes menu.

## Phase invitation-page

Build `InvitationPage` and its route under `app/invitacion/[token]`.

## Phase tests

Add the eight frozen tests plus the lock, flag-off and signup-and-accept tests to `tests/pro.test.tsx`, mocking `fetch` with the contract bodies.

## Verification parts

PRO-002, PRO-007, PRO-011 and PRO-029 are covered by client-level tests with a mocked API that assert the exact request (path, method, CSRF, body) and the contract response handling; PRO-030, PRO-031, PRO-032 by rendering the section; PRO-010 by rendering the invitation page for the four states.
