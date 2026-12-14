# T03 fitos-web: Professional shell: clients list, invitations and profile

## Audit

Proposal `13a-professional-collaboration` assigns this task PRO-023 (contract case, web side), PRO-033 (shell), PRO-034 (Clientes) and PRO-035 (Invitaciones). Test identity is fixed: classname `tests/pro.test.tsx` and the frozen point names. The base holds T02: the vendored `contracts/professional-api.md`, the typed client `app/collaboration/api.ts` (CSRF, validators, `CollaborationError`, `me`, `received`, `accept`), `format.ts` and the flag probe. The member shell (`app/shell`, `app/app/layout.tsx`, `SessionGuard`) is member-only and reads `GET /api/auth/me`, which a professional session cannot use (`not_a_member`). Frozen sources: `delta_PRO.md` (PRO-R06, PRO-R09), `contracts/professional-api.md`, accepted concepts 01 (clientes) and 04 (invitaciones) under `docs/design/concepts/13a/`.

## Decisions

1. Routes: `/pro` (redirects to `/pro/clientes`), `/pro/clientes`, `/pro/invitaciones`, `/pro/perfil`, in `app/pro/layout.tsx`, outside `/app`, so the member shell never wraps them. The client file `/pro/clientes/{id}` belongs to T04; Abrir ficha links to it.
2. Session guard `ProGuard` uses the contract only: `GET /api/pro/me`. 401 goes to `/login?next=`, `403 not_a_professional` (a member session) replaces the route with `/app/hoy`, 404 (flag off) shows the unavailable state, other failures a retry state. It provides the professional to its children.
3. `ProShell` reuses the shell layout classes of `app/shell/shell.css` (sidebar, rail, bottom bar, top bar) with only three links, labelled "Navegación profesional lateral", "compacta" and "inferior" as in the concepts; no member destination, no Asistente, no Comunidad. No new colors; `professional.css` holds layout only, using tokens.
4. `SessionGuard` (member) sends a `403 not_a_member` reply of `auth.me` to `/pro/clientes`, so a professional who signs in lands in the professional shell. All other behavior is unchanged.
5. Clientes loads `GET /pro/clients?status=active&q=` and `status=ended&q=` in parallel with the typed client and shows both sections (Clientes activos with "N de 20 clientes", Clientes finalizados with name and end date only). The concept's Activos/Finalizados toggle is replaced by the two sections because PRO-034 asks that the list split active and ended; the search applies to both. Empty (no query, no clients) shows the concept copy and a Ver invitaciones link; an empty search shows a no-results line; at `active_count >= limit` the limit card shows. Rows show name, scope chips and "Cliente desde dd/mm/aaaa"; the contract has no last-activity field so none is invented.
6. Invitaciones loads `GET /pro/invitations`, Pendientes with Aceptar and Rechazar and Anteriores without actions. Accept maps `409 client_limit` to the limit message (invitation stays pending), `409 email_mismatch` to the "Esta invitación es para otro correo" confirmation with Vincular y aceptar (`link_account: true`), `410` to the unavailable message. The typed client gains `clients` and `decline`.
7. Perfil shows name, email and specialty read-only, and Cerrar sesión through `auth.logout`. Styling only through `app/ui`; the consistency lock and its empty exceptions list stay untouched.

## Impact and regression

New files under `app/professional` and `app/pro`, one extra branch in `SessionGuard`, two additions to the collaboration client and format helpers. Regression: ACC-001 and SYS-003 through the full suite, including the consistency and design tests and the existing guard tests.

## Persisted data

All phases declare `changes_data: false`: no storage or migration; the screens read and write only through the professional API.

## Phase client

Add `collaboration.clients(status, q)` (validated `{items, active_count, limit}` where a client holds only id, name, scopes, status, started_at, ended_at, rejecting extra keys such as email or handle) and `collaboration.decline(id)`, plus the Spanish copy helpers for the professional screens.

## Phase shell

Build `ProGuard`, `ProShell`, the `/pro` layout and pages, the Perfil screen and the member guard redirect.

## Phase clients

Build `Clients` and the `/pro/clientes` page.

## Phase invitations

Build `ReceivedInvitations` and the `/pro/invitaciones` page.

## Phase tests

Add the four frozen tests to `tests/pro.test.tsx` with mocked `fetch` bodies from the contract; make the existing navigation mock controllable so tests set the pathname and observe redirects.

## Verification parts

PRO-023 by the client list with Ana, Luis and Eva through filter and ended calls and the leak-rejecting validator; PRO-033 by rendering guard and shell for a professional and a member; PRO-034 by rendering Clientes with clients, none and 20 active; PRO-035 by rendering Invitaciones, accepting, declining the cap refusal and checking Clientes afterwards.
