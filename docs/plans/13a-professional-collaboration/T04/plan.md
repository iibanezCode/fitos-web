# T04 fitos-web: Client file with scope tabs and the width review

## Audit

Proposal `13a-professional-collaboration` assigns this task PRO-024 (web half of a contract case), PRO-036 (web half of a contract case), PRO-037 (web case) and PRO-046 (manual width review). Test identity is fixed: classname `tests/pro.test.tsx` and the frozen point names; PRO-046 is manual in the proposal and has no frozen test, so the plan adds its own automated link. The base holds T03: the `/pro` shell with `ProGuard`, `ProShell`, the Clientes list whose rows link to `/pro/clientes/{id}`, the typed client `app/collaboration/api.ts` (CSRF, validators, `CollaborationError`) and `format.ts`. Frozen sources: `delta_PRO.md` (PRO-R06, PRO-R09, PRO-R13), `contracts/professional-api.md` and the accepted concept 02 (ficha del cliente) under `docs/design/concepts/13a/`. The backend T02 builds the read endpoints in parallel, so the web mocks the frozen contract bodies.

## Decisions

1. Routes: `/pro/clientes/[id]` (Resumen), `/pro/clientes/[id]/entreno`, `/nutricion`, `/progreso`, all inside the `/pro` layout so the guard and shell wrap them. One `ClientFile` component receives the client id and the active tab.
2. Grants come from the summary only (`GET /pro/clients/{id}/summary`, key `scopes`). The tab bar is the shared `Segmented` with links, labelled "Secciones de la ficha" as in the concept, and holds Resumen plus one tab per granted scope in the order Entreno, Nutrición, Progreso. A tab for a scope that is not granted is never rendered.
3. A direct visit to a scope path whose scope is not in the summary shows the access-not-granted state ("Acceso no concedido", link to the summary) and does not call the scope route. A `403 scope_not_granted` from a scope route (the grant was removed after the summary) shows the same state.
4. A `404 not_found` from the summary or from a scope route means no active relation (revoked, unknown or other client). The screen drops the summary and the scope data from state and shows only "Acceso retirado" with the link "Volver a Clientes" to `/pro/clientes`. The file reloads the summary on every tab change, so a revoked relation is noticed at the next tab and no previous value is kept.
5. Resumen reads the summary alone (it writes no audit event); a scope tab reads its route, which the backend audits. Only granted scopes get a block. Values the contract does not fix in shape (session rows, routines, target, trends, records) are read defensively: a field that is absent is not shown and nothing is invented. A finding records that the inner shapes of those bodies are not frozen in the contract.
6. Leak guard in the client: the summary validator rejects a body that holds `training`, `nutrition` or `progress` for a scope missing from `scopes`; every body of the file is scanned and rejected when any key is `email`, `handle`, `community`, `recipe`, `recipes`, `note` or `notes`. The file is read-only: no input, textarea, select, form or edit button; the only buttons are Reintentar.
7. States follow the concept: loading skeleton, error with Reintentar, empty copy when a granted scope has no data, not-granted and withdrawn. Styling only through `app/ui` and tokens; `clientfile.css` holds layout only (and `professional.css` receives the same width hardening) (wrapping, `min-width: 0`, a single column below 768 px) and no color literal. The consistency lock and its empty exceptions list stay untouched.
8. PRO-046: the manual review at 390, 768 and 1280 px, in both themes and at 200% zoom belongs to delivery. The task adds an automated test over the stylesheets and the rendered file (wrapping, shrinkable children, stacked columns, tokens only, no positive tabindex).

## Impact and regression

New files under `app/professional` and `app/pro/clientes/[id]`, additions to the collaboration client and format helpers. The Clientes rows already link to the route. Regression: ACC-001 and SYS-003 through the full suite, including the consistency and design gate tests.

## Persisted data

All phases declare `changes_data: false`: no storage or migration; the screens only read through the professional API.

## Phase client

Add `collaboration.summary(id)`, `training(id)`, `nutrition(id)` and `progress(id)` with the validators and the leak guard of decision 6, and the copy helpers (access messages, number and duration formatting).

## Phase file

Build `ClientFile` (guard of grants, tab bar, states), `ClientScopes` (Resumen, Entreno, Nutrición and Progreso views), the four route pages and `clientfile.css`. The shared `/pro` stylesheet `professional.css` is hardened in this phase too: its grid and flex children get `min-width: 0` and its rows wrap, so the width review covers the whole /pro layout.

## Phase tests

Add the four tests to `tests/pro.test.tsx` with mocked `fetch` bodies from the contract.

## Verification parts

PRO-024 by rendering Resumen for a training and progress client and by the validator refusing a nutrition key or an email; PRO-036 by rendering the tabs for a nutrition and progress client, the two tabs and the Entreno path; PRO-037 by turning the relation into 404 and changing tab; PRO-046 by the stylesheet and render assertions listed above, with the browser review left to delivery.
