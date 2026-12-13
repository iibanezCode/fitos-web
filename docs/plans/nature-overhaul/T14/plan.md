# Plan T14 (fitos-web): Empty, loading and error states with motion, and the empty exceptions list

Proposal `nature-overhaul` (frozen), base `afc7404` (develop with web T01–T13 integrated). Cases: DSN-009 (DSN-R04), DSN-006 (DSN-R03), DSN-032 (DSN-R10, manual; this task adds its
automated contribution). Sources: DESIGN.md v3.0 («Motion», «Component layer», «Feedback», «Page
structure», «Empty, loading, and error states»), decisions D06, D17 (the exceptions list ends empty),
D22, mockup 06, `INVENTARIO.md` §0 (EmptyState / Skeleton / PageHeader rows), the T04–T13 plans and
notes, and the product owner's dead-CSS rule of 2026-12-13.

No persisted data, backend or contract change (`changes_data: false`). No new product copy: titles,
sentences, actions and loading texts come from the current code; catalog specimens reuse product
strings. No concept. The Docker stack is not touched. No prototype: code, tests and specs were read.

## Audit (base afc7404)

- **Lock.** No T14 entry; at `afc7404` `EXCEPTIONS` is already an empty typed record (T13 removed the last 14 and
  the `listed.length > 0` line) and `check()` finds nothing. `no_exception_remains` (DSN-009) does not exist yet.
- **Motion.** `ui.css` already gates every transition and animation under `no-preference` on motion
  tokens (lift and press, tooltip fade, dialog and sheet entry, chart draw and grow, spinner); the
  skeleton pulse is in `status.css`; there is no toast. DSN-006's test checks fixtures and every file.
- **Loading.** `app/app/loading.tsx` draws the T03 skeleton from `.skeleton*` in `status.css`; about 35
  screens show a `role="status"` sentence («Cargando tus rutinas guardadas…», …) and the Hoy cards a
  plain «Cargando…»; the session check shows «Comprobando tu sesión…» as bare text; `.cardio-skeleton`
  and `.community-skeleton` are unanimated sunken bars.
- **Empty.** About 20 section or list empties are plain text or ad hoc cards (inventory: «10+ listas en
  texto plano»); some have a heading, a sentence and a link, others one line.
- **Errors.** T07–T13 moved screen errors to error `Callout`s with a retry; T14 only audits leftovers.
- **Page titles.** No `PageHeader`: 41 `<h1>` in 30 files outside `app/ui`.

## Decisions

1. **Shared layer.** `app/ui` (now with ActionBar, Checkbox, Figure, Timer from T10) gains, with catalog specimens, `ui-catalog` rows and `ui.css` rules (one
   declaration per line):
   - `Skeleton({variant, label, status = true})`, `SKELETON_VARIANTS = page | card | list | lines`:
     `div.ui-skeleton ui-skeleton--{variant}` whose blocks (`.ui-skeleton-block`, `surface-sunken`,
     `--shadow-carved-sm`, `aria-hidden` wrapper) follow the final layout (page: eyebrow, title and two
     carved cards; card: heading, figure, lines; list: three rows; lines: two lines) and one
     `span.sr-only` with the label, `role="status"` unless `status={false}`. Pulse
     `--duration-pulse` / `--ease-in-out` only under `no-preference`.
   - `EmptyState({icon, title, level, children, action})`: `div.ui-empty-state`, flat (callers put it
     in a card when needed, so nothing carved is nested), centred: the icon at `--icon-lg` in
     `text-tertiary` (aria-hidden), the title in Fraunces (`h{level}` when `level` is given, else a
     `p`), one `text-secondary` sentence, at most one action (the caller's primary `ButtonLink` or
     `Button`).
   - `PageHeader({title, eyebrow, subtitle, children})` (product owner, Q1, 2026-12-13): `header.ui-page-header` with the only
     `h1`, optional eyebrow and subtitle paragraphs and a slot for the segmented control or actions.
2. **Loading** (Q3 and Q6, accepted by the orchestrator 2026-12-13). Every screen-level loading sentence becomes a `Skeleton` of the matching
   variant whose label is today's text and whose role is today's role (status stays status; Hoy's
   plain notes become `status={false}`). The route `loading.tsx`, the `Suspense` fallback,
   `SessionGuard`'s check and `ResetPassword`'s wait use the `page` or `lines` variant. The `role="status"` element carries `aria-label` equal to the label (a status takes no
   name from content) and the same text in a `sr-only` span, so both `getByRole('status', {name})` and
   `status.textContent` queries keep passing: `com.test.tsx` 231 (name «Cargando tu perfil»), `profile.test.tsx`
   16, `rtn-lifecycle` 204 («Cargando tus rutinas archivadas»), `routine-list` 10, `session-history` 19 (text
   contains «Cargando»), `nav.test.tsx` 460–465 («Comprobando tu sesión…» never replaces the shell), `hoy.test`
   78 and `nav.test.ts` 65 (the text is gone after load), `ai-chat` (the only status is «Estoy preparando»; the
   Asistente's «Cargando Asistente…» is not on screen then). The long visible sentences of Comunidad,
   PublicProfile and Notificaciones stay as today's muted paragraph beside the Skeleton (no copy removed);
   only the `div[role=status]` and `.community-skeleton` blocks become the Skeleton. Inline waits
   inside a control (the disabled «Cargando…» option, a busy «Cargar más») stay as they are.
3. **Empty** (product owner, Q4 and Q5, 2026-12-13). Every section- or list-level empty becomes an `EmptyState` with today's title
   (a heading keeps its level; a lone sentence becomes the title as a `p`), today's sentence and
   today's single action as primary; no action or sentence is added. The icon is the area's
   navigation icon (Hoy `House`, Entreno `Dumbbell`, Progreso `ChartNoAxesColumn`, Nutrición
   `Utensils`, Comunidad and Notificaciones the icons their top-bar links use); the Asistente keeps
   T11's mark. Inline notes inside populated rows («Sin dato», «Sin realizar», «Aún no hay una
   sesión anterior.») stay text.
4. **Errors.** Any screen error still outside an error `Callout` with its retry moves to one; retry
   labels keep today's words (pinned and existing copy).
5. **Titles** (product owner, Q1, 2026-12-13). Every `h1` outside `app/ui` renders through `PageHeader`
   with the same text, level and order, except `/` (kept by the product owner's T06 answer,
   with its `app/styles.css` rule, which stays untouched). With only a title `PageHeader` renders the bare
   `h1.ui-page-header-title`, so every direct-child and descendant selector that exists today keeps matching
   (`.account-section > h1`, `.hoy-header h1`, `.auth-main h1`, the pinned `.hoy-header p:first-child` date
   stays beside it); with an eyebrow, subtitle or children it wraps them in `header.ui-page-header`. Screens
   whose pinned classes (`.auth-eyebrow`, `.auth-intro`, `.hoy-header`) fix the paragraphs keep them and use
   the bare title. **No `h1` rule becomes dead**: the same `h1` renders inside the same containers, so
   `.routines h1`, `.session-header h1`, `.history h1`, `.account-section > h1`, `.community-screen h1`,
   `.community-notifications h1`, `.community-identity h1`, `.nutrition-add h1`, `.nutrition-labels h1`,
   `.assistant-head h1`, `.auth-main h1`, `.hoy-header h1`, `.status-page h1` and `.catalog h1` all stay (layout
   or margin only; `.status-page h1` keeps its centred type), and `auth-cuenta-design.test.tsx` 215–216 (its
   exact selector lists of `auth.css` and `account.css`) is unchanged. `app/styles.css` and
   `app/catalog/catalog.css` are not edited (the catalog page's `h1` moves in `Catalog.tsx`, phase
   `states-layer`).
6. **Motion.** The skeleton pulse moves to `ui.css`; no new motion kind (no Toast: product owner, Q2, 2026-12-13). DSN-006's
   frozen test additionally checks the real motion list of DESIGN «Motion» in `ui.css`.
7. **Dead CSS** (product owner, 2026-12-13). Deleted, by selector: `status.css` `.skeleton`, `.skeleton-card`, `.skeleton-row`, `.skeleton-lines`,
   `.skeleton-block`, `.skeleton-eyebrow`, `.skeleton-title`, `.skeleton-heading`, `.skeleton-ring`,
   `.skeleton-figure`, `.skeleton-line`, `.skeleton-line.short` and `@keyframes skeleton-pulse`;
   `sessions.css` `.cardio-skeleton`; `community.css` `.community-skeleton`, `.community-skeleton.tall`.
   The empty-card rules (`.routine-card`'s use as an empty block, `.history-card` as an empty block, and the
   like) are not deleted wholesale: a rule is deleted only when no element uses its class after the
   `EmptyState` swap, each named in the phase's implement result and read by no pinned test, or its test is
   revised in the same phase (the probe at implementation start lists them; none is an `h1` rule).
8. **Lock.** `EXCEPTIONS` stays as an empty typed record (DSN-008's fixture audit still uses
   `audit()`); no entry is added.
9. **Finding (product owner, Q2, 2026-12-13; recorded after the plan closes, before implement;
   non-blocking).** Remove `Toast`, `--z-toast` and the toast entry from DESIGN.md (no screen uses a
   toast after T13's info `Callout`s); note that retry labels other than «Reintentar» stay where
   existing copy and tests fix them.

### Pinned assertions that change (names unchanged; each revised check is at least as strong; which checks fail at base is listed under Tests)

1. `error-pages.test.tsx` `a_loading_route_shows_the_skeleton`: `.skeleton-block` (>= 6, aria-hidden),
   `.skeleton-card` x2 and the `status.css` rules and pulse → `.ui-skeleton-block` (>= 6, aria-hidden)
   inside two `.ui-skeleton-card` carved blocks of `.ui-skeleton--page`, the same recipes read from
   `ui.css`, and the pulse as the only motion on `.ui-skeleton-block`, under `no-preference`, with the
   same value pattern; `status.css` has no motion. Forced by DSN-R04 (loading states only from
   `app/ui`) and the dead-CSS rule.
2. Owned design tests that allow `surface-sunken` only on `.cardio-skeleton` / `.community-skeleton`:
   `entreno-design.test.tsx` (line 182, `where.includes("sessions") ? [".cardio-skeleton"] : []`) and
   `com-design.test.tsx` (line 146, `[".community-skeleton"]`) now expect no sunken fill (`[]`), as
   `auth-cuenta-design.test.tsx` already does. Dead-CSS rule; each stays at least as strong.
3. No test changes for titles: the `h1` rules stay (decision 5), `auth-cuenta-design.test.tsx` is unchanged.

### Tests

Which new or revised checks fail at base (`afc7404` `app/`) and which pass:

- **Fail at base:** the three `ui.test.tsx` tests and the `ui-catalog` rows (the components do not exist);
  `motion_stops_under_reduced_motion` with the added real-motion checks (no `.ui-skeleton-block`);
  revised `a_loading_route_shows_the_skeleton` (no `.ui-skeleton-block`); `every_route_follows_the_v3_recipes`
  (41 `h1`, 40 loading statuses, two sunken skeletons); revisions 2 (the two sunken allowances: base still
  has the skeleton rules, the revised `[]` expectation fails).
- **Passes at base (declared):** `consistency.test.ts` `no_exception_remains` (frozen DSN-009), because T13
  emptied the list. It guards the end state; its failure mode is shown in a throwaway probe (restoring one
  T13 file's raw `<button>` makes it fail), not committed.
- `consistency.test.ts` `no_exception_remains`: `EXCEPTIONS` is `{}` and over every app file `check()` and
  `dialogCheck()` return nothing.
- `design-system.test.ts` `motion_stops_under_reduced_motion` (frozen DSN-006), added checks: `ui.css`
  declares under `no-preference`, on motion tokens, the lift and press of raised controls
  (`--duration-base`), the tooltip fade (`--duration-fast`), dialog and sheet entry
  (`--duration-medium`), chart draw (`--duration-draw`) and grow (`--duration-grow`) and the skeleton
  pulse on `.ui-skeleton-block` (`--duration-pulse`, `--ease-in-out`); every `--duration-*` token of
  `scale.css` is used by a gated declaration.
- `ui.test.tsx` (owned): `a_skeleton_names_its_status_and_hides_its_blocks` (status with `aria-label` and the
  same sr-only text, blocks aria-hidden, `status={false}` has no role), `an_empty_state_keeps_its_title_and_one_action`,
  `the_page_header_holds_the_only_h1` (bare title vs wrapped).
- `ui-catalog.test.tsx`: rows `Skeleton` (variants), `EmptyState`, `PageHeader`.
- `tests/visual-pass.test.tsx` (owned, DSN-032 contribution) `every_route_follows_the_v3_recipes`.
  **T01 guard:** it enumerates app files exactly as `consistency.test.ts` does
  (`readdirSync("app", { recursive: true })`, paths relative to `app/`), reads them only through
  `readSource` / `readCss` with the `app/` path built inside the call, never `appCssFiles`, and no literal
  starts with `app/`. Checks: (a) over every `.tsx` outside `ui/`, `catalog/` and the root `page.tsx`, no
  `<h1>` (titles come from `PageHeader`); no `role="status"` element or `*-note` element whose literal text
  starts with «Cargando» or «Comprobando»; no `*-skeleton` class; (b) over every feature stylesheet (all
  `.css` outside `ui/`, `design/`, `catalog/` and the root `styles.css`): `color` only a text role
  (`text-*`, `action-text`, `attention-text`, `on-action`) or `inherit`; no `surface-sunken`; no outline
  removal (`outline: none|0`; the two `var(--focus-ring)` outlines of `.assistant-log` and `.hoy-tile-link` are
  allowed); `z-index` only `var(--z-*)`; `width`/`min-width` in px at most 390 (`max-width` content caps such
  as 720, 1100 and 1240 px are layout, allowed); one declaration per line. I probed `afc7404`: after this task
  the only rules that would violate these are the two sunken skeletons and the `status.css` skeleton rules,
  all deleted here, so no allowance map is needed; (c) rendering the empty and loading states of one screen
  per area shows a `.ui-empty-state` and a `.ui-skeleton`.

## Impact and regression

Visible change: loading skeletons on every screen, empty states, page headers, no layout change
otherwise. Implementation runs `implement … --full-suite`, `npx tsc --noEmit`, and a production build (`error-pages.test.tsx` already covers `/` and the 404), and shows the new and revised tests listed under Tests failing against the base `app/`. Regression: all
web tests (last task); DSN-R04 lock, DSN-003, DSN-006, DSN-R09 error pages, NAV-048 titles, the catalog.

## Product owner's answers (2026-12-13, recorded as decisions above)

- **Q1** Build `PageHeader` in `app/ui` (h1, optional eyebrow and subtitle, slot for segments or
  actions) and route every `h1` outside `app/ui` through it, keeping text, level and order (decisions 1, 5).
- **Q2** No `Toast`; non-blocking fitos-docs finding after the plan closes (decision 9).
- **Q3** (accepted by the orchestrator) Each screen's current loading text is the Skeleton's hidden
  label with its current role (decision 2).
- **Q4** Every empty section or list becomes `EmptyState`, no new copy or actions; short notes in
  filled rows stay text (decision 3).
- **Q5** Each area's navigation icon at `--icon-lg`; the Asistente keeps its T11 mark (decision 3).
- **Q6** (accepted by the orchestrator) Four shared Skeleton shapes (decision 1).

## Phase states-layer

`Skeleton`, `EmptyState`, `PageHeader`, `SKELETON_VARIANTS`, exports, `ui.css` rules and pulse, catalog
specimens, the `ui-catalog` rows, the owned `ui.test.tsx` tests and the DSN-006 additions.

## Phase route-states

`app/app/loading.tsx` on `Skeleton` (page), the `Suspense` fallback, `SessionGuard` and `ResetPassword`
waits; `status.css` skeleton rules deleted; `NotFound`, `global-error` and `AuthFrame` titles on
`PageHeader`; pinned revision 1.

## Phase entreno

Sessions, routines, exercises and history: loading `Skeleton`s, empty `EmptyState`s (Dumbbell), page
titles on `PageHeader`, `.cardio-skeleton` and dead empty-card and `h1` rules deleted (revision 2 for
T10's test).

## Phase nutricion

Nutrición screens: loading, empty (Utensils), titles, dead rules.

## Phase progreso-hoy

Progreso and Hoy: loading (Hoy cards `status={false}`), empty (ChartNoAxesColumn, House), titles
(`.hoy-header` keeps the pinned date line), dead rules.

## Phase social-cuenta

Comunidad, notificaciones, perfil público, Asistente, Ajustes and onboarding: loading, empty, titles,
`.community-skeleton` and dead rules (revision 2 for T12's test).

## Phase lock-and-pass

`no_exception_remains` (DSN-009) and `tests/visual-pass.test.tsx` (DSN-032
contribution).
