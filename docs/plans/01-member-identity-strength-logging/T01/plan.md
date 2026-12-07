# Plan T01 · fitos-web · Design foundation, shell and web test suite

Proposal `01-member-identity-strength-logging`, revision `ca42630`. Assigned
cases: NAV-001, NAV-002, NAV-003, NAV-004, NAV-005, NAV-006, NAV-010. Decisions
D01, D05, D15 and D16 of `decisions.md` apply. No contract is consumed or
produced by this task: it ships before any API call exists.

## Audit of the repository

`fitos-web` is the bootstrap Next.js app and nothing else:

- `app/page.tsx:1-44` is the home page. It reads `FITOS_API_URL`, calls
  `/api/health` and prints «API conectada» or «API no disponible» (SYS-003,
  SYS-004). It must keep working unchanged.
- `app/layout.tsx:1-13` is the root layout (`lang="es"`, imports
  `app/styles.css`). `app/styles.css:1-16` has only a system font, a centered
  `main` and an `h1`. There are no tokens, fonts, components or routes under
  `/app`.
- `package.json:6-11` has scripts `dev`, `build`, `start`, `typecheck` and no
  test dependency, although `product.yaml` already declares the default suite as
  `npx vitest run --reporter=junit --outputFile=artifacts/web-tests.xml`
  (commit `2035f4c`). That command fails today: Vitest is not installed.
- `tsconfig.json:17` includes only `app/**`, so `tests/` would not be
  type-checked. `.gitignore` does not ignore `artifacts/`.
- `Dockerfile:7` runs `npm run build && npm run typecheck`; there is no
  `package-lock.json` (the Dockerfile falls back to `npm install`).
  `.github/workflows/ci.yml` only runs `docker build .`.
- Not in the repo: authentication (T02/fitos-web), Hoy, Entreno and Progreso
  content (later tasks), a theme switch, Tailwind.

Design inputs read: `DESIGN.md` (tokens, layout by viewport, shell invariants,
measured contrast), `docs/information-architecture.md`, `docs/design/concepts/01`
(mobile concepts for auth, Entreno home and logger only).

## Decisions of this plan

These are plan-level technical decisions, inside the frozen scope.

1. **Suite.** Vitest with `jsdom` and `@testing-library/react`, `.test.ts` and
   `.test.tsx` under `tests/`. The JUnit `classname` is the file path (for
   example `tests/nav.test.ts`) and the `name` is the test title, so every linked
   test is a top-level `test()` with the exact snake_case name of the link, never
   inside a `describe`. The first run must confirm both fields in
   `artifacts/web-tests.xml`; if the reporter differs, fix the links, not the cases.
2. **No Playwright in T01.** D15 allows it, but `product.yaml` declares only the
   Vitest suite. Viewport behavior is tested through pure functions and the CSS
   source; the real layout at 1280, 768 and 390 px stays manual in delivery
   (NAV-001 to NAV-004, NAV-006, NAV-010 are `Web: Manual`).
3. **Styling without Tailwind.** Plain CSS with variables, one stylesheet per
   concern. `DESIGN.md` speaks of mapping the variables into Tailwind; T01 does
   not add it. Deviation to record in `DESIGN.md` (see open question 2).
4. **Tokens.** `app/design/tokens.css` defines the semantic roles of `DESIGN.md`
   (`--bg-canvas`, `--surface-card`, `--text-primary`, `--action-primary`,
   `--attention-estimate`, `--focus-ring`, and the rest of both tables). Light is
   the default; dark applies with `prefers-color-scheme: dark` and with a `.dark`
   class that wins, so concepts and tests can force it. Feature code never uses a
   raw hex outside `tokens.css`. Fonts: Newsreader and Geist through
   `next/font/google`, exposed as variables.
5. **Breakpoints in one place.** `app/shell/breakpoints.ts` exports 768 and 1024
   px and the 600 px height rule; `shell.css` repeats them in media queries and a
   test compares both, so they cannot drift. Mode: ≥1024 sidebar; 768–1023 and
   ≥600 tall rail; anything else bottom bar (also the short landscape phone).
6. **Three tabs only (D05).** Hoy, Entreno, Progreso, routes `/app/hoy`,
   `/app/entreno`, `/app/progreso`. Ajustes is `/app/ajustes`, reached from the
   account row (sidebar, rail) or the avatar in the mobile top bar. No
   Herramientas group, no bell, no Nutrición: they have no behavior in 01
   (`information-architecture.md`, "a destination appears only when it has
   behavior"). The pages of Hoy, Entreno, Progreso and Ajustes are title-only
   stubs; later tasks fill them.
7. **The shell is not gated here.** The session guard arrives with T02/fitos-web;
   T01 builds the `/app` layout so the guard can wrap it without changing it.
8. **Tab state is client memory.** A module-level store keyed by tab remembers
   the last `pathname + search` and the scroll offset of that tab. Pressing a tab
   saves the current tab's state, navigates to the target tab's remembered href
   (or its root) and restores its scroll after render. In memory only: no
   `localStorage`, no cookies, so no persisted data (all phases
   `changes_data: false`). A full reload resets it, which NAV-004 does not require.
9. **Segment by URL.** `/app/entreno?segmento=rutinas|sesiones`. The page is a
   server component that reads `searchParams` and resolves the segment with a pure
   `resolveSegment`; an absent or unknown value falls back to `rutinas`. The
   control is two links, so reload and back/forward work without client state.
10. **Focused flow.** The bottom bar is rendered from a shell context. A
    `<FocusedFlow />` component, mounted by a page, sets the flag in a layout
    effect and clears it on unmount. The mechanism cannot be route-based because
    the draft logger and the finished-session detail share
    `/app/entreno/sesiones/[id]` (`entreno-tab.md`, concept README assumption 2);
    T05/T06 render `<FocusedFlow />` only for drafts. Known limitation: on a hard
    reload of a draft the bar can show for one frame before hydration; the manual
    NAV-006 check at 390 px must look for it.
11. **Concepts (D16).** Production of the nine pending concepts is part of this
    task, as a manifest plus HTML concept files, and an automated check over the
    manifest. Where the files live is open question 1.

## Open questions for review

1. **Where do the concept files and the `generatedConcepts` list live?** The
   frozen NAV-010 points say «Open docs/design/concepts/01» and «listed in
   DESIGN.md generatedConcepts», both in `fitos-docs`, but this task can only
   write inside the `fitos-web` worktree and D16 says docs is not a task
   repository. Plan default: concept sources in `fitos-web`
   `docs/design/concepts/`, and Igor registers them in `DESIGN.md` and the docs
   folder by hand in `fitos-docs` after review. Alternative: a proposal review to
   change the points or add a docs path to T01. Recommendation: the default,
   because the points only need the folder to exist at delivery time.
2. **Plain CSS instead of Tailwind.** Confirm, and record the deviation in
   `DESIGN.md` («any deviation from DESIGN.md recorded»). Recommendation: plain
   CSS now; Tailwind can map the same variables later.
3. **Dark mode trigger.** `DESIGN.md` says light is the default and defines no
   switch. This plan follows the system preference plus a `.dark` override.
   Recommendation: keep it; Ajustes has no theme setting in 01.

## Impact and regression

- Impact: `app/layout.tsx` and `app/styles.css` change, which touch the home
  page at `/`. Regression cases SYS-003 and SYS-004 (home page status text) stay
  valid and are checked manually; the markup of `app/page.tsx` is not edited.
- `package.json` gets dev dependencies and a `test` script; the Docker build
  keeps `build` and `typecheck` and now type-checks `tests/`.
- No change to routes outside `/app/**`, no API, no persisted data, no contract.

## Verification parts

Each assigned case has its own automated contribution; the manual validation of
the visual and tactile part belongs to delivery.

- **NAV-001**: `the_sidebar_lists_the_three_tabs_and_the_profile_opens_ajustes`
  (`tests/shell.test.tsx`). `shellMode(1280, 800)` is `sidebar`; the sidebar
  lists Hoy, Entreno and Progreso as links to their routes and the account row
  links to `/app/ajustes`.
- **NAV-002**: `an_icon_rail_shows_the_three_tabs_from_768_to_1023`
  (`tests/shell.test.tsx`). `shellMode` is `rail` at 768×1024 and 1023×768, and
  `bottom-bar` at 768×500; the rail renders the three tabs with accessible names.
- **NAV-003**: `a_bottom_bar_shows_the_three_tabs_below_768`
  (`tests/shell.test.tsx`). `shellMode(390, 844)` is `bottom-bar`; the bar renders
  the three tabs; the CSS media queries equal the exported breakpoints.
- **NAV-004**: `each_tab_returns_to_its_own_stack_and_scroll`
  (`tests/tab-memory.test.ts`). Scroll Entreno, open a detail in Progreso, switch
  back and forth: each tab returns its own href and offset.
- **NAV-005**: `the_segment_is_addressable_by_url` (`tests/nav.test.ts`).
  `?segmento=sesiones` resolves to Sesiones and the rendered control marks it
  active; rendering again from the same URL (reload) gives the same result; an
  unknown value falls back to Rutinas.
- **NAV-006**: `the_logger_hides_the_bottom_bar_and_the_detail_keeps_it`
  (`tests/focused-flow.test.tsx`). A child with `<FocusedFlow />` removes the
  bottom bar; the same shell with a plain child keeps it; unmounting restores it.
- **NAV-010**: `every_concept_meets_the_design_gates`
  (`tests/design-gates.test.ts`). Every manifest entry lists 390 and 1280 px in
  light and dark, the four states (empty, loading, error, saved), semantic tokens
  only (no raw hex in the concept sources) and Spanish copy, and the manifest
  covers the nine screens of the frozen NAV-010 points. The review of the concepts
  themselves is the manual delivery step.

## Phase suite

Install `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react` and
`@testing-library/dom` as dev dependencies, generate `package-lock.json`, add the
`test` script (`vitest run`) and `vitest.config.ts` (jsdom, React plugin, tests
under `tests/`, no `passWithNoTests`). Add `tests` and `vitest.config.ts` to the
`tsconfig.json` include, `artifacts/` to `.gitignore`, and a test step to
`.github/workflows/ci.yml` next to `docker build .`. Document `npm test` in
`README.md`.

Test `the_suite_runs_in_a_dom_environment` renders a trivial React element into
`document` to prove jsdom and JSX work. Done when the declared command from
`product.yaml` exits 0 and `artifacts/web-tests.xml` shows the file path as
`classname` and the title as `name`.

## Phase tokens

Create `app/design/tokens.css` with the light and dark role tables of `DESIGN.md`
as CSS variables, and `app/design/base.css` with body, headings (Newsreader) and
text (Geist) styles from the typography table, focus ring and `tabular-nums`
helper. Load the two fonts with `next/font/google` in `app/layout.tsx` and attach
their variables to `<html>`. Replace `app/styles.css` with imports of the design
files, keeping the centered `main` and `h1` rules the home page uses so `/` looks
the same.

Tests: `light_and_dark_define_the_same_semantic_roles` parses `tokens.css` and
asserts both themes define the same set of variable names;
`documented_text_pairs_meet_wcag_aa` computes the contrast of the pairs in the
«Measured contrast» table of `DESIGN.md` from the token values and requires 4.5:1
for text pairs. Risk: `next/font/google` fetches at build time, so the Docker
build needs network; if that is unacceptable, switch to the `geist` package and a
self-hosted Newsreader before implementing.

## Phase shell

Add `app/shell/breakpoints.ts` (constants and `shellMode(width, height)`),
`destinations.ts` (the three tabs with label, route and icon), `Shell.tsx`
(client shell with the context), `Sidebar.tsx`, `Rail.tsx`, `BottomBar.tsx`,
`TopBar.tsx` (mobile: title and avatar link to Ajustes) and `shell.css`. Add
`app/app/layout.tsx` using the shell, `app/app/page.tsx` redirecting to
`/app/hoy`, and title-only pages for `hoy`, `entreno`, `progreso` and `ajustes`.
Sidebar is 256 px, rail 72–80 px, active item filled with `action-primary` and
radius `lg`, inactive `text-secondary`, as in `DESIGN.md` «Application shell»;
every icon has an accessible name; the active tab uses `aria-current="page"`. All
three navigations are in the DOM only as the active mode needs them: CSS shows one
and hides the other two, and `shellMode` gives the same answer for tests.

Tests in `tests/shell.test.tsx` carry the NAV-001, NAV-002 and NAV-003 names listed
above. The page `/` and the root layout are not touched in this phase.

## Phase tab-state

Add `app/shell/tab-memory.ts` (store: `remember(tab, href, scrollY)`,
`target(tab)`, `reset()`) and a client hook `useTabMemory` used by the tab links
in the three navigations: on press it saves the leaving tab, navigates with
`next/navigation` and restores the arriving tab's scroll after the route renders.
Add `app/shell/SegmentedControl.tsx` (two links, active segment with
`aria-current`) and `resolveSegment` in `app/app/entreno/segment.ts`; the Entreno
page reads `searchParams` (a promise in this Next version; confirm in the installed
docs before writing) and renders the control with Rutinas and Sesiones stubs.

Tests: `each_tab_returns_to_its_own_stack_and_scroll` in `tests/tab-memory.test.ts`
and `the_segment_is_addressable_by_url` in `tests/nav.test.ts` (no JSX in that
file: use `createElement` and `react-dom/server`). The in-memory store is not
persisted, so there is no data to migrate.

## Phase focused-flow

Add `app/shell/FocusedFlow.tsx` and extend the shell context with `focused`.
`BottomBar` is not rendered while `focused` is true. The top bar and the content
padding that reserve space for the bar read the same flag, so no blank strip is
left at the bottom. `FocusedFlow` sets the flag in `useLayoutEffect` and clears it
on cleanup.

Test `the_logger_hides_the_bottom_bar_and_the_detail_keeps_it` in
`tests/focused-flow.test.tsx` mounts the shell with a child that includes
`<FocusedFlow />`, then with a plain child standing for the finished-session
detail, then unmounts the first one. The pages that use it arrive with T05/T06.

## Phase design-gates

Write `docs/design/concepts/manifest.json` and the concept HTML files for the nine
screens of the frozen NAV-010 points: auth set (sign in, register, check your
email), onboarding, Hoy empty state, Entreno home, routine editor, session logger
with the conflict state, session detail, Progreso Entreno segment and Ajustes
index. Existing mobile concepts of `fitos-docs` (`docs/design/concepts/01`) are the
starting point for auth, Entreno home and the logger; they lack 1280 px and
several themes. Each concept covers 390 and 1280 px, light and dark, empty,
loading, error and saved states, semantic tokens only, final-length Spanish copy,
and a deviation list when it departs from `DESIGN.md`. They must show the shell of
this task (bottom bar at 390, sidebar at 1280, bar hidden in the logger).

Test `every_concept_meets_the_design_gates` reads the manifest and checks the
structural gates listed under NAV-010 above, and fails if one of the nine screens
is missing. Acceptance of each concept by Igor and the update of `DESIGN.md`
`generatedConcepts` happen outside this task (open question 1). This is the
largest phase; if it grows, it can be split without touching the others because
only `tokens` and `shell` precede it.
