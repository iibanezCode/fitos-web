# Plan T04 (fitos-web): shared component layer in app/ui, consistency lock and the /app/design catalog

Proposal `nature-overhaul` (frozen), base `a474cc1` (develop with web T01, T02 and T03
integrated). Cases: DSN-007 and DSN-008 (DSN-R04), DSN-010 and DSN-011 (DSN-R05). Sources:
DESIGN.md v3.0 («Component layer», «Depth system», «Motion», «Layers, sizes and icons»,
«Buttons», «Cards», «Meters», «Inputs and forms», «Navigation and segmented controls»,
«Badges, chips, and status», «Feedback»), decisions D05, D06, D17 and D22, INVENTARIO.md §4
(shared component catalog) and §11 step 4 (work order), DECISIONES.md decision 16 (the three
locks) and G10, and the accepted mockups 01 (depth, button, chip, field, select, meter, ring,
list and segmented recipes) and 06 (callout and the status-page buttons).

No persisted data, contract or backend change (`changes_data: false` in every phase). No
Recharts, no Stitch. The running Docker stack is not touched. No prototype was built for this
plan; the only check run was a read-only scan of `app/` (TypeScript and PostCSS parsers) to
size the exceptions list below.

## Audit (base a474cc1)

- There is no `app/ui/`. The only shared controls are `app/shared/DecimalInput.tsx`
  (`DecimalInput` and `DecimalNumberInput`: a bare `<input inputmode="decimal">` plus a
  `role="alert"` span with the Spanish decimal message; imported by ten files, by no test) and
  `app/shell/SegmentedControl.tsx` (two Entreno links, no control element).
- Direct control elements outside a shared layer: 93 TSX files have a JSX `button`, `input`,
  `select`, `textarea` or `dialog`, or a `role="dialog"`/`"alertdialog"` element (the
  `createElement` call in `app/design/theme.ts` makes a `meta`, not a control). Control styles:
  14 CSS files select those elements by type, by `[role=…dialog]` or through `::backdrop`, and
  `app/shell/shell.css` and `app/status/status.css` style classes that sit on `<button>`
  elements (`.logout-button`, `.status-button`). `--control-height` and `--shadow-halo` are used
  only by `status.css`; `--scrim` only in dialog backdrops.
- T03's status pages are page-local controls waiting for this task (T03 plan Decision 11):
  `app/app/error.tsx` and `app/global-error.tsx` have a `<button class="status-button
  primary">`, `app/status/NotFound.tsx` uses `<Link class="status-button primary">`, and
  `status.css` holds `.status-button`, `.status-button.primary` and `.status-callout`. Their
  pinned tests (`error-pages.test.tsx`) assert roles, names, hrefs, text and the skeleton CSS,
  not the button or callout classes.
- Tests read app files only through `tests/style-helper.ts` (`readCss`, `readSource`,
  `injectStyles`; `readdirSync("app")` for listings); the T01 guard in `style-helper.test.ts`
  rejects any string literal that starts with `app/` (object keys included) outside those helper
  calls. Writing paths relative to `app/` therefore works for every folder except the route
  tree `app/app/`, whose relative paths start with `app/` again (Decision 13). The route tree
  has two files with controls: `app/app/error.tsx` (T03, migrated here) and the Ajustes menu
  page `app/app/ajustes/page.tsx` (one `<button>` «Volver a cargar ajustes», asserted by
  `settings.test.tsx` `profile_error_keeps_navigation_and_retry` through its text and a click).
- `design-system.test.ts` already reads `app/ui/ui.css` as a token source when it exists
  (DSN-003), checks every CSS file for raw colors and undefined tokens, and checks every
  transition and animation (DSN-006): only under `prefers-reduced-motion: no-preference` (or
  cancelled under `reduce`) and only on motion tokens, with no literal `ms` or easing keyword.
  `style-helper.test.ts` (SYS-010) reparses every app CSS file reformatted.
- `tokens.css` declares the light roles on `:root`, the dark ones on
  `:root[data-theme="dark"]:not(.light)` and on the classes `.dark` and `.light`; a `.dark` or
  `.light` class on any element re-themes its subtree.
- `/app` mounts `ProfileProvider > Suspense > SessionGuard > Shell`; the guard sends a 401 to
  `/login?next=<path>`. `destinations.ts` lists the four tabs; `titleForPath` falls back to
  «FitOS» and `backForPath` to null for an unknown path such as `/app/design`; the top bar links
  only Asistente, Comunidad, the bell and Ajustes. `app/u/[handle]/page.tsx` is the existing
  noindex pattern (`metadata.robots = { index: false, follow: false }`).
- No route uses `notFound()`; the T03 finding stands (under `/app` it would answer 200), and
  this task adds a real page, not a catch-all.

## Decisions

1. **Which components T04 builds (DSN-R04, D05, INVENTARIO §11.4).** The primitives of the
   agreed work order and their DESIGN.md siblings: `Button`, `ButtonLink`, `IconButton`,
   `Spinner` (the busy state of a button), `Card`, `ListRow`, `Stat`, `Meter`, `Ring`, `Field`,
   `Select`, `Textarea`, `NumberField`, `Segmented`, `Tabs`, `Badge`, `Chip` and `Callout`. The
   single `Dialog` with `ConfirmDialog` and `Sheet` is T05 (D05); the chart family
   (`ChartFrame`, `LineChart`, `BarChart`, `ChartTooltip`, `DataTable`) belongs to T09 with
   DSN-R07, except `Sparkline`, which T07 adds because Hoy shows the weight sparkline first
   (NAV-014). `Toast`, `Tooltip`, `PageHeader`, `ActionBar`, `Avatar`, `MacroLine`,
   `Timer`, `EmptyState` and `Skeleton` are added by the task whose screen first mounts them,
   as DESIGN.md's rule says («if a variant is missing, it is added to app/ui»), each with its
   catalog specimen and its row in the catalog test (phase catalog: a missing row fails).
   DSN-R04 is complete only at delivery (DSN-009, T14).
2. **Shape of `app/ui/`.** One file per component family (`Button.tsx`, `Card.tsx`,
   `Meter.tsx`, `Field.tsx`, `Segmented.tsx`, `Badge.tsx`, `Callout.tsx`, `Spinner.tsx`),
   `DecimalInput.tsx`, `ui.css` and `index.ts`, which exports every component and the variant
   arrays (`BUTTON_VARIANTS`, `ICON_BUTTON_VARIANTS`, `CARD_VARIANTS`, `LIST_ROW_VARIANTS`,
   `STAT_SIZES`, `METER_VARIANTS`, `SEGMENTED_VARIANTS`, `BADGE_TONES`, `CHIP_VARIANTS`,
   `CALLOUT_TONES`); each prop type is derived from its array, so the catalog cannot miss a
   variant. Each component file imports `./ui.css` (the existing pattern of feature CSS; Next
   bundles it once), so the global error page, which replaces the root layout, also gets it.
   Rules every component follows: the root element carries `ui-<kebab name>` and
   `ui-<kebab name>--<variant>` for its current variant (the catalog test relies on it); no
   component accepts `className` or `style`, so screens add layout only through their own
   wrappers and cannot restyle a shared control; icons are lucide with `aria-hidden`; text is
   passed in by the caller (no copy is built inside except «sin registro» for a missing figure,
   from DESIGN.md).
3. **Buttons (DESIGN.md «Buttons»).** `Button` renders `<button type="button">` unless `type`
   is given, with `variant` primary (`action-primary`, `on-action`, `--shadow-halo`), secondary
   (default; `surface-raised`, `text-primary`, `--shadow-raised-sm`), tertiary (no fill,
   `action-text`) or danger (no fill, `danger`), optional `wide` (full width at
   `--control-height-lg`) and `icon`. `busy` sets `aria-busy="true"` and `aria-disabled`,
   shows the `Spinner` over the label, keeps the label in the accessibility tree and the width
   (the label turns transparent, not hidden) and swallows clicks, so a busy submit does not
   submit again; `disabled` is the native attribute, drops the shadow and shows
   `surface-muted`, `text-tertiary` and a 1 px `border-strong` outline. Height
   `--control-height`, radius `lg`, label Figtree 600 at `--text-label`. Under
   `prefers-reduced-motion: no-preference` raised variants lift 1 px on hover and drop with
   `--shadow-pressed` on `:active` (`--duration-base`, `--ease-out`). `ButtonLink` is a Next
   `Link` with the same variants and `wide`. `IconButton` is a 44 px circle with a required
   `label` (its `aria-label`), an `icon`, variants raised (default) and quiet, and `disabled`.
   `Spinner` is a decorative ring (`aria-hidden`) that turns only under no-preference
   (`--duration-pulse`, `--ease-in-out`); with a `label` it becomes a `role="status"` inline
   wait with that hidden text. Focus uses the global `:focus-visible` ring of `base.css`.
4. **Cards (DESIGN.md «Cards»).** `Card` with `variant` carved (default; `surface-card`,
   `--shadow-carved`), raised (`surface-raised`, `--shadow-raised`) or flat, radius `xl`,
   padding `--space-md` below 768 px and `--space-lg` from 768 px, and `as` (`section`,
   `article`, `div`, `ul`, `ol`; a list resets its markers and lets the rows draw dividers).
   `ListRow` (an `li`) with `title`, optional `detail`, `value` and `action`; with `href` the
   whole row is a link with a chevron; `selected` raises it. Its variants (plain, action, link,
   selected) are set as modifier classes from those props. Rows are at least 52 px with a
   `border-subtle` divider between them. `Stat` with `label`, `value` (text, formatted by the
   caller), `unit`, optional `change` (raised pill), `goal` and `caption`, and `size` hero
   (`--text-hero`, `--text-hero-mobile` below 768 px) or compact (`--text-title`); value in
   Fraunces with tabular figures, unit in Figtree; a `null` value is the empty state
   «sin registro» in `text-tertiary`.
5. **Meters (DESIGN.md «Meters»).** `Meter` with `label`, `value`, `max`, `min` (0) and
   `valueText`: a `role="meter"` element with `aria-valuenow/min/max`, `aria-valuetext` and the
   label as its name, the label and value text beside a carved-small `surface-sunken` track
   whose fill (`action-primary`) is sized by an inline width; above `max` the variant is `over`
   (fill `attention`; the caller's text says so), below it `within`. A `null` value is the empty
   state: no fill and «sin registro». `Ring` is the same in an SVG circle (track `surface-sunken`
   with a carved-small drop, arc by `stroke-dasharray`) with an optional `figure` in Fraunces
   at its centre.
6. **Fields (DESIGN.md «Inputs and forms»).** One internal frame gives label above, control,
   hint and error below: the control gets a `useId` id, `aria-describedby` listing hint and
   error, and `aria-invalid` with an error; the error is a `role="alert"` line with a
   `CircleAlert` icon in `danger`. Controls are carved (`surface-card`, `--shadow-carved-sm`)
   with a 1 px `border-strong` outline (`danger` with an error), radius `lg`, height
   `--control-height`. Exported: `Field` (text input; `type` text, email, password, search,
   tel, url, date or time), `Select` (native `<select>` with `appearance: none` and its own
   `ChevronDown`; options as children), `Textarea` (optional `grow`: height follows the content
   up to a CSS maximum, set from `scrollHeight` on input) and `NumberField`. Every control
   accepts its native props except `className`, `style` and `id`.
7. **NumberField and DecimalInput.** `app/shared/DecimalInput.tsx` moves to
   `app/ui/DecimalInput.tsx` unchanged except its import of `../shared/decimal`; it stays the
   raw decimal control (not exported from `index.ts`, so it is not a catalog component) and the
   ten importers change only their import path. `NumberField` is the field frame around it,
   with a `unit` inside the box: given `value` text and `onChange` it renders `DecimalInput`,
   given `value` number and `onValue` it renders `DecimalNumberInput`; the decimal message of
   the control lands under the box and is styled as the field error. Screens move from
   `DecimalInput` to `NumberField` in their own tasks.
8. **Segmented and Tabs (DESIGN.md «Navigation and segmented controls»).** `Segmented` takes a
   group `label`, `options` and `value`: when the options carry `href` it renders a
   `nav` with links and `aria-current="page"` on the selected one (variant links), otherwise a
   `role="group"` of buttons with `aria-pressed` that call `onChange` (variant buttons). The
   track is carved, the selected option is the raised thumb, options are `--control-height`
   high. `Tabs` takes a `label`, `items` (id, label, content) and an optional controlled
   `value`/`onChange`: `role="tablist"`, `role="tab"` with `aria-selected`, `aria-controls` and
   roving `tabIndex`, one `role="tabpanel"` per item labelled by its tab (the others `hidden`),
   and ArrowLeft/ArrowRight (wrapping), Home and End moving focus and selection.
9. **Badges, chips and callouts (DESIGN.md «Badges, chips, and status», «Feedback»).** `Badge`
   is a flat pill with a required text and `tone` positive (`action-pill`, `text-primary`),
   estimate (`attention-soft`, `attention-text`), caution (`caution-soft`, `caution`), neutral
   (`surface-muted`, `text-secondary`), error (`danger` text with a `CircleAlert` icon) or count
   (`attention`, `on-action`). `Chip` is a raised pill (`--shadow-raised-sm`, radius `full`,
   caption 600): static (a `span`) or, with `onClick`, selectable (a button with
   `aria-pressed`; the selected chip is carved small); `disabled` for the selectable one.
   `Callout` is a carved block with an icon, a bold first line (`title`), the detail as
   children and an optional `actions` slot, with `tone` info, caution, error or estimate; it is
   `role="alert"` only with `alert` (DESIGN.md: only for errors that need attention now). Icon
   colors per tone follow the mockups (mockup 06's triangle in `attention-text` for error).
10. **ui.css (D06, DSN-R01, DSN-R03).** One declaration per line, only tokens from
    `tokens.css` and `scale.css` (no hex, rgb or literal radius), every transition and
    animation under `@media (prefers-reduced-motion: no-preference)` on the motion tokens, all
    selectors prefixed `ui-`. The control tokens `--control-height`, `--control-height-lg`,
    `--shadow-halo`, `--shadow-pressed` and `--scrim` belong to ui.css from now on (Decision 12).
11. **Status pages on the shared layer.** `app/app/error.tsx` becomes a `Callout` tone error
    with `alert`, the same title and detail, and actions `Button` primary «Reintentar»
    (calls `reset()`) and `ButtonLink` «Ir a Hoy»; `app/global-error.tsx` uses `Button` primary
    «Recargar»; `app/status/NotFound.tsx` uses `ButtonLink` primary «Ir a Hoy» in both states.
    `status.css` loses `.status-button`, `.status-button.primary` and the `.status-callout`
    rules; the page layout, the 404 figure and the skeleton stay (the skeleton is T14's
    `Skeleton`). Copy, roles, hrefs and the T03 tests are unchanged. «Reintentar» stays a
    **primary** button on the full-screen error page, as in the accepted mockup 06 and T03:
    decided by the product owner on 2026-12-13 (plan review Q2). DESIGN.md «Feedback» says
    «Retry offers a secondary «Reintentar»»; the reading recorded here is that the secondary
    rule applies to a retry inside a card or other content, and the retry of a full-screen
    error is the page's main action. A fitos-docs finding asks DESIGN.md «Feedback» to say so
    (Reintentar secondary inside a card, primary on a full-screen error page); it is recorded
    after this plan closes and before `implement` starts, never while an implement request is
    open. The same phase migrates the one control of the Ajustes menu page,
    `app/app/ajustes/page.tsx`: «Volver a cargar ajustes» becomes a secondary `Button` with the
    same text and handler (Decision 13 needs the route tree free of exceptions); T06 later adds
    Cerrar sesión to that page (D20).
12. **The consistency check (DSN-007, DSN-R04, decision 16).** `tests/consistency.test.ts`
    holds a pure check over parsed files (`Source` and `Stylesheet` from the helper) that
    returns one violation per offending element or rule, naming the file, the element or the
    selector, and what it is. Scope: every `.ts`, `.tsx` and `.css` file under `app/` except
    `app/ui/`, read through `readSource`/`readCss` from a `readdirSync("app", { recursive:
    true })` listing. A TSX or TS file violates with a JSX `button`, `input`, `select`,
    `textarea` or `dialog` element, an element with `role="dialog"` or `"alertdialog"`, or a
    `createElement` call for one of those tags. A CSS rule violates when a selector selects one
    of those elements by type (also inside `:is()`, `:where()`, `:not()` or `:has()`), selects
    `[role=dialog]` or `[role=alertdialog]`, uses `::backdrop`, `::placeholder`,
    `::file-selector-button` or a `::-webkit-`/`::-moz-` pseudo-element, names a class that
    some file under `app/` outside `app/ui/` puts in the `className` of a direct control
    (string literals of the attribute, so a feature class on a `<button>` is a button style
    wherever it is styled), or names a `ui-` class (a shared component is never restyled in a
    screen); or when a declaration uses a control token of Decision 10.
    **Button-styled links** (decided by the product owner on 2026-12-13, plan review Q1): a CSS
    rule outside `app/ui/` also violates when a selector selects `a` by type or names a class
    that some file outside `app/ui/` puts in the `className` of a `Link` or `a` element (string
    literals of the attribute), and the rule declares a `background` or `background-color`
    whose value uses `var(--action-primary)` or `var(--surface-raised)`, or a `box-shadow` whose
    value uses a `var(--shadow-raised…)` token (`--shadow-raised`, `--shadow-raised-sm`). At
    `a474cc1` it flags three rules, all in files already listed: the current link of the
    sidebar and rail in `shell/shell.css` (T06), `.community-button` in
    `community/community.css` (T12) and `.nutrition-strip a[aria-current]` in
    `nutrition/nutrition.css` (T08). **Remaining gap**, left to the catalog, the DESIGN.md rule
    (the other two locks of decision 16) and the final visual pass DSN-032: a control look
    built on an element or class the check cannot tie to a control or a link (a `div` or
    `span` with a click handler, or a class composed at run time that never appears as a string
    literal in a `className`); a link drawn as a button only with literal values or with other
    tokens (for example `--action-soft` or `--surface-card` fills, a `border-strong` outline or
    a literal 44 px height, as `.cardio-link` in `sessions.css` and `.nutrition-summary-link`
    in `nutrition.css` are today); and a field look (carved fill and `border-strong` outline)
    applied to a non-control element. Those two existing link rules sit in files that stay
    listed for their own other violations (T10, T08), so their tasks rebuild them with
    `ButtonLink` when they empty those files.
13. **The exceptions list (DSN-008, D17).** A constant in `consistency.test.ts` maps each file
    (path relative to `app/`, sorted) to the task of this proposal that removes its last
    violation, with the task titles of the frozen proposal in a `TASKS` map limited to T05–T14
    (T04 cannot own an entry). The list was generated by running the check over the app at this
    task's commit, not written by hand; when it drifts the test prints the unlisted and the
    stale files. **How paths are written** (review finding on the T01 guard): every key and
    every path in the test is relative to `app/` and is turned into a file path only inside a
    helper call (`readSource(`app/${path}`)`, `readCss(`app/${path}`)`), so no literal starts
    with `app/` and the guard runs unchanged with no literal split to avoid it. The only
    folder where that convention would produce such a literal is the route tree `app/app/`;
    it carries no exception: after this task its two files with controls are clean
    (`app/app/error.tsx` and `app/app/ajustes/page.tsx`, Decision 11), and the DSN-007 test
    asserts that no file whose listing path has `app` as its first segment (a comparison of the
    folder name, not a path) has a violation. Since the list only shrinks after T04 and new
    code must mount `app/ui`, no route-tree entry is ever needed. Owner rule: the sheet and confirmation files of INVENTARIO §5 → T05 (their
    whole file: T05 migrates every sheet and confirmation); `shell/` → T06; `hoy/` → T07; `nutrition/`
    → T08; `progress/` → T09; `routines/`, `exercises/`, `sessions/` and `history/` → T10;
    `assistant/` → T11; `community/` → T12; `account/` and `auth/` → T13. A file whose dialog
    T05 replaces but whose screen keeps other controls (`routines/RoutineEditor.tsx`,
    `account/ProfileForm.tsx`, `assistant/Messages.tsx`) belongs to its screen's task. Expected
    size at the tested commit: 103 entries (88 TSX, 15 CSS):
    - T05 (18): assistant/DeleteSheet.tsx, community/BlockSheet.tsx, community/ReportSheet.tsx,
      community/Sheet.tsx, exercises/ExerciseDeleteDialog.tsx, history/ConfirmDelete.tsx,
      hoy/StreakSheet.tsx, nutrition/EntrySheet.tsx, nutrition/RecipeLogSheet.tsx,
      nutrition/ScanSheet.tsx, progress/ConfirmMeasurementDelete.tsx,
      progress/MeasurementSheet.tsx, progress/TargetSheet.tsx, routines/ExercisePicker.tsx,
      routines/ExerciseSheet.tsx, routines/RoutineDeleteDialog.tsx, sessions/DiscardSession.tsx,
      sessions/DraftSheet.tsx.
    - T06 (2): shell/Shell.tsx, shell/shell.css.
    - T07 (2): hoy/Hoy.tsx, hoy/hoy.css.
    - T08 (19): the other nutrition TSX files with controls and nutrition/nutrition.css.
    - T09 (11): eight progress TSX files, progress/body.css, progress.css, training.css.
    - T10 (22): exercises, history, routines and sessions screens and their four CSS files.
    - T11 (4): assistant/Assistant.tsx, Conversations.tsx, Messages.tsx, assistant.css.
    - T12 (11): ten community TSX files and community/community.css.
    - T13 (14): five account and six auth TSX files, account.css, onboarding.css and auth.css
      (Onboarding, Preferences, ProfileForm, Security, SettingsFrame,
      account.css, onboarding.css, ForgotPassword, LoginForm, RegisterForm, ResetPassword,
      SessionGuard, VerifyEmail, auth.css).
    The exact entries are whatever the check reports at the tested commit; a difference from
    these counts is explained in the implementation record. Later tasks delete their entries
    when they migrate a file; a migration that leaves another listed CSS file without violations
    (its only offence was a class shared with a migrated button) must delete that entry too,
    since a stale entry fails.
14. **The catalog page (DSN-R05, D17, G10).** `app/app/design/page.tsx` (server component)
    exports `metadata = { title: "Catálogo · FitOS", robots: { index: false, follow: false } }`
    (the pattern of `/u/[handle]`) and renders `Catalog` from `app/catalog/Catalog.tsx`
    (client) with `app/catalog/catalog.css` (layout only, one declaration per line as D06 requires
    for new CSS, tokens only). It lives under `/app`, so the layout's
    guard already sends a visitor to log in and the shell frames it; no destination, top bar
    entry, sidebar, rail or bottom bar link points to it, and `destinations.ts` and the top bar
    are untouched. The page imports only `react`, `next` (types), `lucide-react`, `../ui` and
    its CSS, so it reads no profile and calls no API (no member data). Layout: an `h1`
    «Catálogo de componentes», then two panels side by side from 1024 px (stacked below): a
    `section` with the class `light` and heading «Claro», and one with `dark` and «Oscuro»;
    the classes re-declare the theme tokens, so each panel paints its theme whatever the
    member's theme; each panel sets its own `bg-canvas` background and `text-primary` color.
    Each panel renders the same specimens: per exported component a `section` with
    `data-component="<Name>"` and an `h3` with the name, showing every variant from its array
    and its states — busy and disabled buttons, disabled controls, fields with hint and with
    error, empty `Stat`, `Meter` and `Ring`, and interactive `Segmented`, `Tabs` and selectable
    `Chip` holding local state. Specimen text names the component, the variant and the state;
    sample figures are the mockups' examples (01, 04); none is member data. `/app/design` gets
    no concept (G11a).

## Impact and regression

- New files only, except: the ten `DecimalInput` importers (import path), the three status
  pages, `status.css` and the Ajustes menu page (Decision 11). Nothing in the shell, the navigation, the screens' CSS
  or any pinned test changes; no test name changes and no assertion is edited or removed.
- `design-system.test.ts` (DSN-003 over `ui.css` and `catalog.css`, DSN-006 motion of the
  button lift and the spinner), `style-helper.test.ts` (SYS-010 over the new CSS and the guard
  over the new tests), `error-pages.test.tsx` (the migrated status pages), the decimal users'
  tests (`acc`, `exc`, `nut-foods`, `off`, `rtn`, `ses`, `session-conflict`,
  `session-logger`, `trp`), `settings.test.tsx` (the Ajustes reload button), `nav.test.tsx` (the shell has no catalog link) cover the changes.
- `/app/design` is a new prerendered route under the existing layout; `/` keeps answering
  200 and unknown routes keep falling through to the root not-found (no catch-all).
- Verification: `implement --full-suite`, plus `npx tsc --noEmit` and `next build`; on the
  build (`next start` on a spare port, stopped afterwards) `/` 200, `/app/design` 200 with
  `<meta name="robots" content="noindex, nofollow">`, `/app/no-existe` 404.
- Known follow-ups for later tasks: each migrating task deletes its exception entries; each
  task adding a component adds its specimen and its row in `ui-catalog.test.tsx`; T05 adds the
  dialog family and `one_dialog_implementation_remains`; T14 adds `no_exception_remains`.

## Phase ui-layer

Create `app/ui/` (Decisions 1–10): the component files, `ui.css`, `index.ts`, and
`DecimalInput.tsx` moved from `app/shared/` (Decision 7) with the ten import paths updated
(`account/WeightField.tsx`, `nutrition/{EntrySheet,FoodForm,OffCopyForm,QuantityStep,
QuickEntry,RecipeEditor,RecipeLogSheet,TargetForm}.tsx`, `sessions/SessionLogger.tsx`). New
`tests/ui.test.tsx` (not tied to a case) pins the behaviour the catalog does not show:
`a_busy_button_keeps_its_name_and_ignores_clicks` (aria-busy, the label still names it, a
click and a submit do nothing, the spinner is hidden from assistive technology),
`tabs_move_with_the_arrow_keys_home_and_end` (roles, `aria-selected`, `aria-controls`, the
visible panel, wrapping), `a_field_links_its_hint_and_error` (label, `aria-describedby`,
`aria-invalid`, the alert), `the_number_field_reads_the_decimal_comma` (text and number modes,
the unit, the Spanish message on unreadable text) and `meters_expose_their_value_and_the_over_state`
(`role="meter"` values and text, the over and empty states of `Meter` and `Ring`). The
existing suites listed in the impact section keep passing.

## Phase route-pages-on-ui

Apply Decision 11 to `app/app/error.tsx`, `app/global-error.tsx`, `app/status/NotFound.tsx`,
`app/status/status.css` and `app/app/ajustes/page.tsx`. `settings.test.tsx`
(`profile_error_keeps_navigation_and_retry`) is unchanged and keeps passing (it finds
«Volver a cargar ajustes» by text and clicks it). `error-pages.test.tsx` is unchanged and keeps passing (roles, names,
hrefs, copy, the single «Recargar» button of the global error and the skeleton rules), and
`design-system.test.ts` keeps passing over the trimmed `status.css`.

## Phase catalog

Add `app/app/design/page.tsx`, `app/catalog/Catalog.tsx` and `app/catalog/catalog.css`
(Decision 14). New `tests/ui-catalog.test.tsx` with the two frozen names:

- `the_catalog_shows_every_component` (DSN-010): imports `* as ui from "../app/ui"`; the
  exported components are its PascalCase function exports. A table in the test lists, per
  component, its variant array (`ui.BUTTON_VARIANTS`, …, or none) and the states it has among
  busy, disabled, empty and error (Button: busy, disabled; IconButton, Chip: disabled; Field,
  Select, Textarea, NumberField: disabled, error; Stat, Meter, Ring: empty; the rest none); the
  table's keys must equal the exported components, so a new export without a row fails. It
  renders `Catalog`, injects `tokens.css`, `scale.css`, `ui.css` and `catalog.css` through the
  helper, finds the light and dark panels and checks that each panel's computed `--bg-canvas`
  and `--text-primary` are the light (`:root`) and dark (`.dark`) values read from `tokens.css`.
  In each panel every component has exactly one `[data-component]` section containing its
  `ui-<kebab>` root; every variant appears as `ui-<kebab>--<variant>`; busy is a root with
  `aria-busy="true"`, disabled a `:disabled` control, error an `aria-invalid="true"` control
  described by a visible message, empty a `ui-<kebab>--empty` root.
- `the_catalog_is_private_and_unlisted` (DSN-011): with the stable `next/navigation` and
  profile mocks of `nav.test.tsx`, mounts `app/app/layout.tsx` around the design page on
  `/app/design`: when `auth.me` rejects with a 401 the router replaces to
  `/login?next=%2Fapp%2Fdesign` and no catalog heading is shown; when it resolves, the
  «Catálogo de componentes» heading is inside `main.shell-content`. The page's `metadata.robots`
  is `{ index: false, follow: false }`; no link in the sidebar, the rail, the bottom bar or the
  top bar has an `href` starting with `/app/design` (rendered shell on `/app/design` and on
  `/app/hoy`), no destination does, `titleForPath` and `backForPath` give no catalog entry; the
  page and `Catalog` import only the allowed modules (read with `readSource`) and the rendered
  catalog contains none of the mocked member's data (display name, e-mail).

## Phase consistency-lock

New `tests/consistency.test.ts` with Decisions 12 and 13 and the two frozen names:

- `a_direct_control_outside_ui_fails_the_check` (DSN-007): a fixture screen parsed from text
  (`fixture/Screen.tsx` with a `<button>` and `fixture/screen.css` with `.fixture-form input {
  border: … }`) yields exactly two violations naming the file and `<button>`, and the file and
  `.fixture-form input`; the same screen built with `Button` and `Field` imported from `../ui`
  and layout-only CSS yields none (and `ui.Button` and `ui.Field` exist). Further fixture lines
  pin each rule of Decision 12 (a `<dialog>`, `role="alertdialog"`, `createElement("select")`,
  `:is(button, a)`, `::backdrop`, a class on a `<button>` styled in another file, a `ui-`
  class, `var(--shadow-halo)`) and that `app/ui/` files are not checked; one more fixture line
  pins the button-styled link rule (a class on a `Link` styled with `background:
  var(--action-primary)` in another file is a violation, the same class with a layout-only
  rule is not). Then the real app: every file with a violation is listed (no unlisted
  violation), no file of the route tree (first listing segment `app`) has a violation, and
  `catalog/`, `status/` and `global-error.tsx` have none.
- `every_exception_names_its_task` (DSN-008): the list is sorted; every entry is a file that
  exists in the `app/` listing, outside `app/ui/`, has at least one violation and names a task
  in `TASKS` (T05–T14 of this proposal, with their frozen titles); a fixture shows that a
  listed file without violations is reported as stale and a listed missing file as missing.
