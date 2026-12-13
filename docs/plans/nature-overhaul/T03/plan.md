# Plan T03 (fitos-web): theme cookie before hydration, shell kept mounted and the error and loading pages

Proposal `nature-overhaul` (frozen, docs 2580be0), base b65b52e (develop with web T01
and T02 integrated). Cases: NAV-011 and NAV-050 (NAV-R05), NAV-046 (NAV-R02), NAV-049
(NAV-R04, the errores concept only), DSN-020, DSN-021, DSN-022 and DSN-023 (DSN-R09).
Sources: DESIGN.md v3.0 («Theme and Dark Mode», «Identity and Metadata», «Depth system»,
«Motion», «Feedback», «Empty, loading, and error states»), decisions D02, D09, D13, D19,
D22 and D23, the accepted mockup 06 (`assets/design-overhaul-inventario/maquetas/06-estados-y-errores.html`),
the logo files in `assets/design-overhaul-inventario/logo/` and INVENTARIO.md
(SessionGuard at `SessionGuard.tsx:22`).

No persisted data, contract or backend change (`changes_data: false` in every phase; the
only new storage is a browser cookie holding `light` or `dark`). No Recharts, no Stitch.
The running Docker stack is not touched.

## Audit (base b65b52e)

- `app/design/tokens.css` has four theme blocks: `:root` (light), `@media
  (prefers-color-scheme: dark) { :root:not(.light) }` (dark, the automatic mode D23
  removes), `.dark` and `.light`. `tokens.test.ts` requires `:root` and `.dark` as exact
  top-level selectors and compares every block that defines `--bg-canvas` with them
  (by its `color-scheme`).
- `app/layout.tsx` has no theme script; the viewport declares `colorScheme: "light dark"`
  and one `theme-color` per system scheme (`#C8AC86` light, `#262723` dark). DSN-018
  (`the_document_declares_the_theme_color_viewport_and_icons`) pins those two media entries
  against `--bg-canvas` of `:root` and `.dark`, and `colorScheme` light and dark.
- `app/account/ProfileProvider.tsx` `theme(value)` toggles the `dark` and `light` classes
  on `<html>`; `clear()`, a 401 on reload and unmount call `theme()` with no value, which
  removes both. Pinned tests assert exactly that: `clearing_profile_restores_system_scheme`
  (neither class after clear, `className` back to the font classes after unmount),
  `profile_survives_route_changes_and_theme_resets_on_unmount` and
  `clear_invalidates_pending_load_and_deduplicates_calls` (neither class), and
  `dark_theme_choice_is_saved_and_applied` / `failed_save_keeps_previous_theme` (the class
  follows a saved choice and not a failed one). Nothing writes a cookie.
- `app/app/layout.tsx`: `<ProfileProvider><Suspense fallback="Comprobando tu sesión…">
  <SessionGuard><Shell>{children}</Shell></SessionGuard></Suspense></ProfileProvider>`.
  `SessionGuard` keys its state by `pathname + query` and returns the «Comprobando tu
  sesión…» paragraph whenever `state.key !== key`, so every move unmounts the whole Shell
  and runs `auth.me()` again (the D13 bug). The Suspense is required: SessionGuard and the
  Shell's `useTabMemory` call `useSearchParams` and the /app screens are prerendered.
- Pinned guard tests: `guard_hides_shell_until_session_confirmed`,
  `guard_redirects_401_without_exposing_children`, `guard_retries_after_network_failure`,
  `stale_session_check_cannot_expose_next_route` (session.test.tsx), the three of
  onboarding.test.tsx, `profile_survives_route_changes_and_theme_resets_on_unmount` (two
  `auth.me` calls across one route change). All concern the first confirmation or the
  newest check winning; none requires unmounting on a later move.
- `app/shell/tab-memory.ts:6` says the pending offset lives outside the Shell because the
  guard remounts it; `useTabMemory` restores in an effect keyed on `pathname` and `query`,
  and `tab-memory.test.ts` already re-renders one mounted Shell, so it works mounted.
- There is no `not-found`, `error`, `global-error` or `loading` file; unknown routes get
  Next's English default. No route calls `notFound()`. There is no logo component.
- `tests/nav.test.tsx` mocks `useRouter` with a new object per call and `useProfile` with
  a new `clear` per call and no `load` or `ProfileProvider`, so the guard (whose check
  depends on `router`, `load` and `clear`) cannot be mounted there as is.
- The style helper is the only way tests read app CSS and TS (`readCss`, `readSource`,
  `injectStyles`, `readdirSync("app")`); jsdom's `getComputedStyle` resolves custom
  properties of injected stylesheets with selector specificity (checked in a prototype).
- `docs/design/concepts/nature-overhaul/` does not exist yet.

## Decisions

1. **Where the cookie theme lives (NAV-R05, D02).** The inline script of the root layout
   reads `fitos_theme` (`light|dark`, light when absent or invalid) and sets
   `data-theme` on `<html>`; it never calls `matchMedia`. The member's saved theme
   (ACC-R03) stays as the `dark`/`light` class set by ProfileProvider, and whenever a
   theme value is applied (`update`, a loaded profile) ProfileProvider also writes the
   cookie and `data-theme`. Clearing the profile (logout, 401, unmount) still removes the
   classes only, so the pinned assertions hold, and the screen stays in the browser's last
   choice (NAV-050: login after logout keeps the stored theme). DESIGN.md says the script
   sets «the theme class»; using the class would make clearing the profile repaint light,
   which both the pinned tests and NAV-050 rule out, so the cookie layer is an attribute.
   Recorded as a finding for DESIGN.md wording (fitos-docs).
2. **tokens.css (D23).** The `@media (prefers-color-scheme: dark) { :root:not(.light) }`
   block becomes the top-level block `:root[data-theme="dark"]:not(.light)` with the same
   dark declarations as `.dark` (one per line). `:root` limits it to `<html>`, so the
   `data-theme` buttons of the concepts do not pick it up; `:not(.light)` keeps a saved
   light choice on top. `.dark` and `.light` stay. tokens.test.ts needs no change: the new
   block has `color-scheme: dark` and must equal `.dark` in roles and depth tokens.
3. **design-gates `the_color_scheme_follows_the_system_preference` (D23).** Only its
   media-block line changes, as D23 instructs: it now requires no `prefers-color-scheme`
   at-rule in tokens.css and exactly one `:root[data-theme="dark"]:not(.light)` block;
   the html className, `.dark` and `.light` assertions are unchanged. The name stays.
4. **Script and theme color.** `app/design/theme.ts` holds `THEME_COOKIE`,
   `THEME_COLORS` (each theme's `--bg-canvas`, hex), `THEME_META_COLORS` (the same
   colours in `rgb()` notation, derived from `THEME_COLORS`), the script text,
   `paintTheme` and `rememberTheme` (cookie `fitos_theme=<theme>; path=/;
   max-age=31536000; samesite=lax`, not HttpOnly so the script can read it, not Secure so
   local http keeps working; it is a preference, not a credential). The script also
   inserts a `meta name="theme-color"` without media, marked `data-fitos-theme`, as the
   first child of `<head>`: browsers take the first matching theme-color in tree order, so
   it wins over the per-scheme metas that DSN-018 pins, which stay unchanged (the viewport
   reads its hex colours from `THEME_COLORS`). `paintTheme` updates or recreates that same
   meta when the theme changes (a loaded or saved profile). The root `<html>` gets
   `suppressHydrationWarning` because the script adds `data-theme`.

   **Why `rgb()` (review finding).** When React mounts a hoistable `<meta>` (at hydration
   and on later client mounts) it adopts an existing unowned `<meta>` whose `name` and
   `content` are byte-equal to it, without comparing `media` (react-dom-client
   `getHydratableHoistableCache('meta', 'content')`). Next keys the viewport head by
   request id, so each client navigation mounts new viewport metas and unmounts the old
   ones. With the hex content of the first draft, React adopted the script meta as Next's
   matching per-scheme meta and the first navigation removed it, leaving the system-scheme
   colour while `data-theme` stayed dark. Writing the script meta's content as
   `rgb(38, 39, 35)` / `rgb(200, 172, 134)` makes it never equal to any viewport meta (Next
   emits the hex strings of `THEME_COLORS`), so React never adopts it and Next's head
   updates never touch it; it lives outside React for the whole session and only
   `paintTheme` changes it. This is the simplest robust option: no navigation listener,
   no change to Next's head or to DSN-018, and the browser reads either notation as the
   same colour. Re-applying the colour after each navigation was rejected because it would
   still lose the meta between the unmount and the re-apply and needs a hook on every
   route change. A focused check on a production build (`next start`, headless Chrome,
   system light, `fitos_theme=dark`) showed the script meta with no React keys and still
   picked after `/login` → `/no-existe` → `/registro` by client navigation, with no
   console errors.
5. **Session guard (NAV-R02, D13).** The state no longer carries the key. The first check
   shows «Comprobando tu sesión…» (and the error with «Volver a intentar») as today. Once a
   check succeeds, later checks keep `ready`: a move runs `auth.me()` again in the
   background while the shell and the new screen render; a newer move discards an older
   answer (generation counter, as today); a 401 clears the profile and replaces the route
   with `/login?next=<path and query>`; `onboarded: false` still goes to /onboarding; any
   other failure after the first confirmation keeps the screen (only a 401 leaves). The
   Suspense of the app layout stays for the first, prerendered paint. The stale comment in
   `tab-memory.ts` is corrected; its behaviour does not change.
6. **nav.test.tsx mocks.** `useRouter` returns one stable object (`push` is the same
   `nav.push`, plus `replace` and `refresh`), `useSearchParams` reads `nav.search`
   (empty by default), and the ProfileProvider mock exposes one stable store with `clear`
   and `load` and a pass-through `ProfileProvider`. Existing tests keep their calls and
   assertions; only object identity changes, which the app's real router and provider
   already have.
7. **Not-found with a 404 inside the shell (DSN-020, D09).** A catch-all
   `app/app/[...slug]` calling `notFound()` answers 200: the /app layout streams (the
   guard renders the status before the page and the Suspense wraps it), and Next keeps 200
   once streaming starts (prototype: a test segment whose layout wraps the page in a
   Suspense, or in a client gate that renders a status first, answered 200; the same page
   under a plain layout answered 404). So there is no catch-all: every unknown
   route falls through to `app/not-found.tsx`, which Next answers with a 404. It calls
   `connection()` so it renders per request, and a client component chooses by
   `usePathname()`: under `/app/` it renders the app layout (`app/app/layout.tsx`: profile,
   guard and Shell) around «Esta página no existe», «Vuelve a Hoy o usa la navegación de
   abajo.» and Ir a Hoy; elsewhere the lockup, a large «404», «No encontramos esta
   página», «Puede que el enlace esté mal escrito o que la página ya no exista.» and Ir a
   Hoy. Both links go to `/app/hoy` (the label is the same in both mockup states; a visitor
   goes through log in with Hoy as next). Prototype `next start`: `/` 200, `/login` 200,
   `/no-existe` 404, `/app/no-existe` 404 (shell), `/app/entreno/x/y` 404, `/app/hoy`
   200. No `app/app/not-found.tsx` is added: no /app screen calls `notFound()`, and one
   there would answer 200. Recorded as a finding for later tasks.
8. **Screen error (DSN-021).** `app/app/error.tsx` (client) renders, inside the shell, a
   carved callout `role="alert"` with the triangle alert icon (lucide `TriangleAlert`,
   as in the mockup), «No se ha podido cargar esta pantalla», «Comprueba tu conexión y
   vuelve a intentarlo. Tus datos guardados no se han perdido.», a primary «Reintentar»
   that calls `reset()` as the frozen case says (Next 16 also offers `retry()`; the case
   fixes `reset`), and a secondary «Ir a Hoy» link. It never renders `error`.
   Reintentar is primary as in the accepted mockup; DESIGN.md's general Callout pattern
   says a secondary Reintentar, recorded as a concept deviation.
9. **Global error (DSN-022).** `app/global-error.tsx` (client) renders its own `<html
   lang="es">` with `data-theme` from the cookie (the root layout and its script are
   replaced), imports `styles.css` and `status.css`, and shows the compact mark, «Algo ha
   fallado», «FitOS no ha podido mostrar esta página. Recarga para volver a intentarlo.»
   and one primary «Recargar» (`window.location.reload()`). It ignores the error.
10. **Loading (DSN-023).** `app/app/loading.tsx` renders inside the shell the skeleton of
    mockup 06 (two lines, a carved card with a ring and two lines, a carved card with
    three lines) under `aria-hidden="true"`, and `<p class="sr-only" role="status">
    Cargando…</p>`. Blocks are carved small on `surface-sunken`; the pulse
    (`skeleton-pulse`, `--duration-pulse`, `--ease-in-out`, opacity 0.55 at 50 %) is
    declared only under `prefers-reduced-motion: no-preference`.
11. **Logo and CSS.** `app/shell/Logo.tsx` exports `Lockup` and `Mark`, drawn from the
    approved `fitos-lockup` and `fitos-mark` paths (unchanged `d`), with classes coloured
    by tokens in `app/shell/logo.css` (track `text-primary` at 0.2, arc `action-primary`,
    dot `attention`, F and «Fit» `text-primary`, «OS» `action-primary`), `role="img"` and
    the name «FitOS». T06 reuses it in the shell. Page styles live in
    `app/status/status.css`, one declaration per line, tokens only, controls at
    `--control-height`. These buttons and the callout are page-local until T04 builds
    `app/ui`; T04's consistency lock lists or migrates them.
12. **Concept (NAV-049, D07, D17/G11a).** This task gates only the errores concept:
    `docs/design/concepts/nature-overhaul/concept-01.html` with `manifest.json`
    (screen `errores`, 390 and 1280, light and dark, states `not-found`,
    `app-not-found`, `error`, `global-error`, `loading`, `proxy`, copy `es`). It links
    tokens.css and scale.css, uses no hex value (the logo and icons of the mockup with
    token classes), draws the shell (Navegación lateral, top bar, Navegación inferior)
    only around the in-app states, and each panel carries the mockup's own description
    of the state. The first deviation is the acceptance line used by earlier proposals:
    «DESIGN.md generatedConcepts registra este concepto (propose nature-overhaul,
    aceptado por Igor el 2026-12-12).»; the others record the primary Reintentar and the
    Caddy page drawn with tokens. DESIGN.md (fitos-docs) needs its generatedConcepts
    line; this repo cannot add it, so it is recorded as a finding. Hoy, Progreso and
    Asistente concepts belong to T07, T09 and T11.

## Impact and regression

- Every screen: the root layout gains the head script and `suppressHydrationWarning`;
  the theme now depends on the cookie and never on the system, and the chosen theme
  colour survives client navigations (Decision 4). tokens.test.ts,
  design-system.test.ts (DSN-003 over the new CSS files, DSN-004 rendering the layout,
  DSN-006 motion over status.css, DSN-018 unchanged) and the T01 helper guard cover it.
- Members: the saved theme is written to the cookie when the profile loads or is saved;
  preferences.test.tsx and profile-provider.test.tsx keep their assertions.
- Navigation: the shell is no longer remounted on moves; session.test.tsx,
  onboarding.test.tsx, profile-provider.test.tsx, tab-memory.test.ts and aut.test.ts
  keep their assertions; the new test pins the kept shell.
- Unknown routes: 404 with a Spanish page; `/` still answers 200 (prototype check).
- No test name changes; the only edited assertion is the D23 line. The suite runs in
  full (`--full-suite`), plus `npx tsc --noEmit` and `next build`, and the 404 statuses
  are checked on the build with `next start` and curl.

## Phase theme-cookie

Add `app/design/theme.ts` (Decision 4); add the script to the root layout's `<head>`,
`suppressHydrationWarning` on `<html>` and the viewport colours from `THEME_COLORS`;
replace the automatic block of tokens.css (Decision 2); make ProfileProvider's
`theme(value)` call `rememberTheme(value)` when a value is given (Decision 1); change the
D23 line of design-gates (Decision 3). New `tests/theme.test.tsx` mocks next/font and
next/navigation, injects tokens.css, simulates a new load (cookie as kept, no data-theme
or classes, Next's two per-scheme theme-color metas), takes the single head script from
`renderToStaticMarkup(RootLayout)` (none in body) and runs it. It also goes past the first
load: `nextNavigates()` simulates a client navigation as Next and React do it (every
theme-color meta whose content equals a viewport colour is removed, which is what an
adopted node suffers, and fresh per-scheme metas are appended), and the theme colour the
browser would pick must still be the chosen one. NAV-011 navigates after each public
screen; NAV-050 navigates after the profile applies dark and after Preferencias saves
light. NAV-011 also checks that no `THEME_META_COLORS` value equals a viewport colour.
With the hex meta of the first draft both tests fail at the navigation step (checked).
The real browser behaviour stays a manual delivery check (NAV-011 and NAV-050 manual
points).
`public_screens_use_the_last_chosen_theme` (NAV-011) and
`the_chosen_theme_is_painted_first` (NAV-050) as described in the verification parts.

## Phase shell-kept

Rewrite the guard state as in Decision 5 and fix the tab-memory comment. In
nav.test.tsx apply Decision 6 and add `moving_between_screens_keeps_the_shell` (NAV-046):
mount `app/app/layout.tsx` on /app/hoy, keep the top bar and both navigation nodes, move
to /app/entreno and to /app/progreso?segmento=cuerpo with `auth.me` rejecting with a 401
on the last move, observe the DOM for «Comprobando tu sesión…» after the first
confirmation, and check three `auth.me` calls, the replace to
`/login?next=%2Fapp%2Fprogreso%3Fsegmento%3Dcuerpo` and the profile cleared. The test
fails against the base guard (checked).

## Phase status-pages

Add `app/not-found.tsx` and `app/status/NotFound.tsx` (Decision 7),
`app/app/error.tsx` (Decision 8), `app/global-error.tsx` (Decision 9),
`app/app/loading.tsx` (Decision 10), `app/shell/Logo.tsx`, `app/shell/logo.css` and
`app/status/status.css` (Decision 11). New `tests/error-pages.test.tsx` with the four
frozen names: DSN-020 also checks that no `[...` catch-all exists under app/, that the
only not-found file is `app/not-found.tsx` and that it calls `connection()`; DSN-021 uses
a test error boundary inside the Shell (as Next nests it inside the segment layout) and a
reset spy that clears the failure; DSN-022 parses `renderToStaticMarkup(GlobalError)`;
DSN-023 renders the loading page in the Shell and reads status.css and base.css through
the helper. Every test rejects message, stack and digest text.

## Phase concept-errores

Add the concept and manifest of Decision 12 and
`the_overhaul_concepts_meet_the_design_gates` in design-gates.test.ts: it reads the
manifest, requires the acceptance line first and no «pendiente» entry, runs
`checkConcepts` with the errores states, and checks the copy of each state, which states
draw the shell, the lockup on the root 404 and the mark on the global error, the alert
and the hidden loading status. The existing concept tests and `nav.test.ts`
(`the_manifest_of_the_07_concepts_is_consistent`, which does not read this folder) are
unchanged.
