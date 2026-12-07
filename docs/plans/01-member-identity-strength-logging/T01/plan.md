# Plan T01 · fitos-web · Design foundation, shell and web test suite

Proposal `01-member-identity-strength-logging`, revision `ca42630`. Assigned
cases: NAV-001, NAV-002, NAV-003, NAV-004, NAV-005, NAV-006, NAV-010. Decisions
D01, D05, D15 and D16 of `decisions.md` apply. No contract is consumed or
produced by this task: it ships before any API call exists.

## Audit of the repository

`fitos-web` is the bootstrap Next.js app and nothing else:

- `app/page.tsx:1-38` is the home page. It reads `FITOS_API_URL`, calls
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
- `tsconfig.json:15` includes only `app/**`, so `tests/` would not be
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
   not add it. Confirmed by Igor; the deviation is recorded in `DESIGN.md`.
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
    manifest. Files live in `fitos-web`, as confirmed by Igor.

## Resolved by Igor

Answered during plan review; no open questions remain.

1. **Concept files.** Sources live in `fitos-web` `docs/design/concepts/01/`, inside
   T01. Igor registers them in `DESIGN.md` `generatedConcepts` and in the docs
   folder of `fitos-docs` by hand after review; that step is outside this task.
2. **Plain CSS, no Tailwind.** Confirmed. The deviation from `DESIGN.md` (which
   maps the variables into Tailwind) is recorded in `DESIGN.md` by the same manual
   step.
3. **Dark mode.** Follows `prefers-color-scheme` plus a `.dark` class that wins.
   No theme setting in Ajustes in 01.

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
under `tests/`, no `passWithNoTests`). Register `tests/setup.ts` in `setupFiles`; it calls
`afterEach(cleanup)` from Testing Library, because `globals` stays off and the DOM
would otherwise accumulate between tests. Add `tests` and `vitest.config.ts` to the
`tsconfig.json` include (line 15), `artifacts/` to `.gitignore`, `artifacts` to `.dockerignore`, and a test job to `.github/workflows/ci.yml`
next to `docker build .` that runs `actions/setup-node` with Node 24, `npm ci` and
`npm test`. Document `npm test` in
`README.md`.

Test `the_suite_runs_in_a_dom_environment` renders a trivial React element (built with `createElement`, since the file
is `.ts`) into `document` to prove jsdom and JSX work. Done when the declared command from
`product.yaml` exits 0 and `artifacts/web-tests.xml` shows the file path as
`classname` and the title as `name`.

## Phase tokens

Create `app/design/tokens.css` with the light and dark role tables of `DESIGN.md`
as CSS variables, and `app/design/base.css` with body, headings (Newsreader) and
text (Geist) styles from the typography table, focus ring and `tabular-nums`
helper. Load the two fonts with `next/font/google` in `app/layout.tsx` and attach
their variables to `<html>`. Replace `app/styles.css` with imports of the design
files. The global `main` and `h1` rules of the current `app/styles.css:6-16`
(42rem column, `12vh` margin, large `h1`) are scoped to `body > main`: the `main`
of `/` is a direct child of `body` (`app/layout.tsx:10`), while the shell wraps
its own `main` in layout elements. `app/page.tsx` is not edited. `:root`
no longer sets `color-scheme: light dark`: tokens set `color-scheme: light` on
`:root`, `dark` under `prefers-color-scheme: dark` and under `.dark`, and `light`
under `.light`, so the `.dark` class wins. Fonts and background change the look
of `/`; SYS-003 and SYS-004 check only its text.

Variable names are the role names of `DESIGN.md` in kebab case with a leading
`--` (`bg.canvas` is `--bg-canvas`, `attention.text` is `--attention-text`,
`focus` is `--focus-ring`). The list is the union of both tables: `bg-canvas`,
`bg-canvas-muted`, `surface-card`, `surface-muted`, `surface-raised`,
`surface-sunken`, `text-primary`, `text-secondary`, `text-tertiary`,
`border-subtle`, `border-strong`, `action-primary`, `action-hover`, `action-text`,
`on-action`, `action-soft`, `action-pill`, `attention`, `attention-text`,
`attention-soft`, `caution`, `caution-soft`, `danger`, `focus-ring`. Where one
table lacks a role, the other theme's value is reused, not invented: light
`surface-raised` is `#FFFFFF` (same as `surface-card`) and dark `surface-muted` is
`#272C35` (same as `surface-raised`). The `--attention-estimate` name of the CSS
sample in `DESIGN.md` is not defined: the role is `--attention-text`. These two
derived values are a gap in `DESIGN.md` to record there with the other deviations. Under
a dark system preference the `prefers-color-scheme` rule excludes `.light`
(`:root:not(.light)`), so `.light` and `.dark` both win over the system.

Non-color variables live in `app/design/scale.css`, outside the color test:
`--font-display` and `--font-body` (mapped from the variables `next/font` puts on
`<html>`, `--font-newsreader` and `--font-geist`), `--radius-xs`, `-sm`, `-md`,
`-lg`, `-xl`, `-full` and `--space-xs`, `-sm`, `-md`, `-lg`, `-xl`, `-xxl`, with
the values of the `rounded` and `spacing` blocks of `DESIGN.md`. `shell.css` uses
them, not raw values. Add `app/design/scale.css` to the imports of
`app/styles.css`.

Tests: `light_and_dark_define_the_same_semantic_roles` parses `tokens.css` and
asserts both themes define exactly the 24 color variable names above;
`documented_text_pairs_meet_wcag_aa` holds the text pairs of the «Measured
contrast» table of `DESIGN.md` (in `fitos-docs`, not readable from this repo; the
table lists hex pairs, not token names) as constants in the test, each written as
foreground and background token names plus the documented ratio, resolves them
against `tokens.css` and requires 4.5:1 for text pairs and at least the documented
ratio minus 0.1. Risk: `next/font/google` fetches at build time, so the Docker
build needs network; if that is unacceptable, switch to the `geist` package and a
self-hosted Newsreader before implementing.

## Phase shell

Add `app/shell/breakpoints.ts` (constants and `shellMode(width, height)`),
`destinations.ts` (the three tabs with label, route and icon), `Shell.tsx`
(client shell with the context), `Sidebar.tsx`, `Rail.tsx`, `BottomBar.tsx`,
`TopBar.tsx` (mobile: title and avatar link to Ajustes) and `shell.css`. Add
`app/app/layout.tsx` using the shell, `app/app/page.tsx` redirecting to
`/app/hoy`, and title-only pages for `hoy`, `entreno`, `progreso` and `ajustes`.
A tab is active when the pathname equals its route or starts with the route plus
`/`. The bottom bar marks the active tab with `action-primary` icon and label and
no fill, as `DESIGN.md` requires for mobile; sidebar and rail use the filled item.
The mobile top bar shows the page title
and the avatar as a direct link to `/app/ajustes`; the title is derived from the
pathname through a `title` field in `destinations.ts` (Hoy, Entreno, Progreso,
and Ajustes for `/app/ajustes`), so a layout needs no props from pages; the avatar menu with
Herramientas does not exist in 01. Mode follows `shellMode`: width ≥ 1024 is
always sidebar, whatever the height; the 600 px height rule applies only below
1024. `information-architecture.md` words the height rule more broadly, so this is
recorded as the interpretation.

Sidebar is 256 px, rail 72–80 px, active item filled with `action-primary` and
radius `lg`, inactive `text-secondary`, as in `DESIGN.md` «Application shell»;
every icon has an accessible name; the active tab uses `aria-current="page"`. All
three navigations are always in the DOM; CSS shows one and hides the other two
(`display: none`, so hidden ones leave the accessibility tree), and `shellMode`
gives the same answer for tests. Tests therefore assert the destinations of each
navigation by its landmark name (`aria-label`), and `shellMode` for which one is
visible; they do not evaluate CSS.

Components use `usePathname`, `useRouter` and `next/link`; tests mock
`next/navigation` with `vi.mock` (a fixed pathname per test, a spy router) so
`aria-current` and navigation can be asserted outside Next, and render `next/link`
as it comes. Whether `next/link` renders under `react-dom/server` is checked when
writing `tests/nav.test.ts`; if not, that file renders `SegmentedControl` with a
mocked `next/link`.

Tests in `tests/shell.test.tsx` carry the NAV-001, NAV-002 and NAV-003 names listed
above. The page `/` and the root layout are not touched in this phase.

## Phase tab-state

The scrolling element is the window, so the store saves and restores
`window.scrollY`. Add `app/shell/tab-memory.ts` (store: `remember(tab, href, scrollY)`,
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

This phase runs after `tab-state`: both edit `Shell.tsx`, `BottomBar.tsx` and the
navigations in `app/shell`, so `focused-flow` builds on the final form of the tab
links and is reviewed together with them.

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

Write `docs/design/concepts/01/manifest.json` and the concept HTML files, all
under `docs/design/concepts/01/` so that Igor's manual copy into `fitos-docs`
lands where the frozen NAV-010 points say («Open docs/design/concepts/01»). The
manifest has one entry per concept: `id` (`concept-01` to `concept-09`, the ids of
the frozen points), `screen`, `file`, `viewports` (390 and 1280), `themes` (light
and dark), `states` (empty, loading, error, saved), `copy`
(`es`) and `deviations` (a list, empty when the concept follows `DESIGN.md`; each
deviation is a sentence naming the `DESIGN.md` rule it departs from). The existing `.dc.html` of `fitos-docs` load `./support.js` from the design
canvas, so they are references only; concepts here are standalone HTML that load
`app/design/tokens.css` and `scale.css` by relative path
(`../../../../app/design/`), never inlined, so the sources hold no raw hex.
The concepts cover the nine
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
structural gates listed under NAV-010 above, plus the concept sources
themselves: each file exists, has `lang="es"`, links `tokens.css`, contains no
raw hex color, and has an element with `data-state` for each of `empty`,
`loading`, `error` and `saved`; `deviations` must be present as a list, and fails if one of the nine screens
is missing. Acceptance of each concept by Igor and the update of `DESIGN.md`
`generatedConcepts` happen outside this task. This is the
largest phase; if it grows, it can be split without touching the others because
only `tokens` and `shell` precede it.
