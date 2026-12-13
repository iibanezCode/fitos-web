# Plan T10 (fitos-web): Entreno — routines, exercises, loggers with the timer, sessions and history

Proposal `nature-overhaul` (frozen), base `437017e` (develop with web T01–T09 integrated). Cases: CAR-048
(CAR-R07, modified: the stopwatch reads as a running timer and Manual leaves the focused view) and
DSN-028 (DSN-R10, manual; this task adds its automated contribution). Sources: DESIGN.md v3.0
(«Typography», «Depth system», «Motion», «Layers, sizes and icons», «Component layer», «Buttons»,
«Cards», «Inputs and forms», «Navigation and segmented controls», «Badges, chips, and status»,
«Feedback», «Page structure», «2. Training», «Accessibility Baseline»), decisions D05, D06, D13
(archiving a routine needs no confirmation, kept), D16 (session and cardio loggers with the timer,
«solo visual»), D17 and D22, the inventory (`INVENTARIO.md` §4, §7, `detalle-3` §0–§4 and §1.1), the
T04–T09 plans and notes, finding `fitos-web-T05-F90fb6dcb7a164735b5997d31bfcfbe69` (T10 revises
`rtn.test.tsx` 165–167 and 225, `exc.test.tsx` 391 and the `rtn-lifecycle` contrast test, and
deletes the dead dialog rules) and the product owner's dead-CSS rule of 2026-12-13.

No persisted data, backend or contract change (`changes_data: false` everywhere). No new copy: every
label, title and message comes from the current code or the frozen case. No Recharts, no Stitch, no
concept (DSN-028 asks for DSN-R10, not for a matching concept). The Docker stack is not touched. No
prototype: code, tests, specs and inventory were read, plus read-only probes on a copy of the base
(the lock violations of the area, the jsdom contrast of a danger button on the dialog surface, and
the parsing of a `:where()` group by the style helper and the lock).

Revision 2 (after the independent review of operation e679e02b13df4c7e): the duration message stays
linked from both duration fields (FieldFrame merges a caller's `aria-describedby`, `errorId`); the
cardio editor and the strength logger are page-level sections and the ActionBar's padding is
stated; 44 px checks for the selectable Chip and the Checkbox; the DSN-028 sweep covers every
Entreno screen; the grouped sessions link rule stays until `hero` and the phase test lists gain
their missing readers; `his` 66; screen-linked F90fb checks and the contrast guard; CAR-048 proves
the stopwatch keeps its state; the pinned shell.css link rule no longer outranks `ui-button`; the
area label rules go; and, reversing Q5 (orchestrator, DSN-R04), the stat grids use a new shared
`Figure`. Revision 1 is kept as `plan.v1.md`.

## Product owner's answers (2026-12-13)

- **Q1 — Library filters.** Origen (Todos / Mis ejercicios / Archivados) and Tipo (Todos / Fuerza /
  Cardio) are two rows of selectable shared `Chip`s in labelled groups (decision 6). DESIGN «Chip»
  names chips for selectable filters while «Segmented» says a filter is never a second row of pills;
  the contradiction goes to the fitos-docs finding (decision 13). The pinned `exc.test.tsx` 520–521
  reads the group «Tipo» and its three buttons in place.
- **Q2 — The title once on Registrar cardio.** The manual form drops its h2 «Registrar cardio»,
  which repeats the page h1 (DSN-R10, the title once); nothing reads it (decision 7).
- **Q3 — Completed set.** A new shared `Checkbox` in `app/ui` (label above a carved 24 px box in a
  44 px target) with its catalog specimen and `ui-catalog` row (decision 1); DESIGN.md gets a note
  through the finding. The pinned tests find it by role checkbox and «Marcar serie N como
  completada».
- **Q4 — The running indicator.** A static sage dot before «En marcha», no pulse (DESIGN «Motion»:
  no looping decoration; the state is also in text) (decision 1).
- **Q5 — Stat grids** (orchestrator, reversing the first answer after the review: DSN-R04 is frozen
  and figures come only from `app/ui`). The cardio summary, the exercise figures and the history
  stats use a new shared `Figure` (decision 1) placed inside the caller's `dl`; it keeps every pinned
  reading (`exc` 304/532 `.exercise-figures > div` with `dt`/`dd`, `his` 46 `closest('dl')`, `car`
  150/413 whole texts, the caller's «Sin registro»). No DSN-R04 deviation is left.

## Audit (drafted on 6fcdf1d, re-read on 437017e)

- **Lock.** T10 owns 22 entries of `tests/consistency.test.ts`: `sessions/` CardioEntry,
  CardioFinish, CardioLogger, CardioManualForm, CardioStopwatch, FinishSummary, SessionLogger,
  StartFree, StartRoutine, UnsavedChanges and `sessions.css`; `routines/` ArchivedRoutines,
  RoutineDetail, RoutineEditor, RoutineList and `routines.css`; `exercises/` ExerciseDetail,
  ExerciseLibrary and `exercises.css`; `history/` SessionDetail, SessionHistory and `history.css`.
  The probe lists 143 violations: raw buttons, inputs, selects and textareas, area-wide control
  rules (`.sessions button`, `.routines button, .routines a`, `.history :is(button,a)`, input and
  checkbox rules of the set row, `.cardio-*` field rules) and classes on raw controls
  (`session-start`, `session-finish-primary`, `cardio-save`, `cardio-primary`, `routine-primary`,
  `routine-danger`). EntrenoHero, DraftBanner, DraftSheet, DiscardSession, ExercisePicker,
  ExerciseSheet, the delete dialogs and `shell/SegmentedControl.tsx` have none (T05 migrated the
  dialogs and sheets).
- **Bug of CAR-048.** `CardioLogger` keeps `CardioStopwatch` mounted in `<div hidden>` so the
  stopwatch keeps its state; its `FocusedFlow` stays mounted too, so Manual keeps the focused shell
  and hides the bottom bar. The clock is a bare `<p role="timer">` in the body font with the state
  as a grey line (`detalle-3` §1.1).
- **Visual debt (DSN-R10).** Flat cards with a border, outlined buttons whose primary depends on
  the area, text on `surface-sunken` (`.cardio-stats div`, `.routine-badge`, `.cardio-modes`, the
  shell's `.segmented-control`), literal radii, sizes and `z-index: 5`, errors as unstyled
  `role=alert` paragraphs, «Registrar cardio» a link drawn as a button (`.session-free`), the hero's
  «Crear rutina» unstyled (`routine-primary` outside `.routines`), the manual form repeating the
  page title.
- **Pinned structure** (exact readings that decide the markup): the manual-form messages are
  themselves the alerts with the ids in `aria-describedby` (`car.test.tsx` 155–186); the
  RoutineDetail action alert holds a heading (`rtn-lifecycle` 162); the cardio detail rows'
  exact `textContent` (`his.test.tsx` 48–49); `.exercise-figures > div` with `dt`/`dd` (`exc` 304,
  532); whole figure texts in the cardio summary (`car` 150, 413); RoutineList has one list and only
  the routine names as h3, RoutineDetail only the exercise names as h2, ArchivedRoutines no button,
  and the detail's buttons in a fixed order (`routine-list`, `rtn-lifecycle`); `.routine-badge`,
  `.history-kind`, `.history-figures`, `.history-stats`, `.routine-kind`, `.routine-detail-*`
  stay; `RoutineEditor.tsx` carries an `inputMode="decimal"` attribute (`rtn` 173); the finish bar is
  a `footer` with two buttons (`car` 588–599, `ses` 138–146).
- **Shared readers.** `nav.test.tsx` `the_interactive_controls_reach_44_px` reads routines.css,
  sessions.css (one grouped rule `.draft-banner a, .session-card a, .session-hero-actions a,
  .sessions a, .session-summary a`; `find` needs every selector of the group), history.css and
  shell.css `.segmented-control a` and `.shell-content [role=alert] a, .body-dialog a, .shell-content
  section > a` (specificity 0,2,1, above `.ui-button`, so it replaces the padding of every
  `ButtonLink` in a `Callout`, whose root has `role=alert`, or directly in a section). T09 changed no file of the area, nor `Field`, `Callout` or `shell/`: it added the chart
  family (`Charts.tsx`, rows in `ui-catalog`), moved Progreso to `Segmented` (so Entreno's
  `SegmentedControl` is the last user of shell.css `.segmented-control`), made `WeekSummary` a carved
  `Card` in `div.week-summary` (its place on Entreno left to T10), and in `nav.test.tsx`
  `the_interactive_controls_reach_44_px` (346–387) replaced the Progreso entries by a check that
  the Progreso sheets style no `a`, `button` or `select` and that `ui.css` gives `.ui-button`,
  `.ui-segmented-option`, `.ui-control` and `.ui-data-table summary` `--control-height` (44 px).
  T10 adds no chart, so `ui-charts.test.tsx`'s list is unchanged.

## Decisions

1. **New shared components** (DESIGN «Page structure», «Component layer»: a missing variant is
   added to `app/ui`, `ui.css` and the catalog). Each gets a catalog specimen and a row in
   `ui-catalog.test.tsx`; the rules are tokens only, one declaration per line.
   - `Timer({label, time, state})`, `TIMER_STATES = running | paused | idle`: `div.ui-timer
     ui-timer--{state}` (carved: `surface-card`, `--shadow-carved`, radius `xl`) holding the state
     line `p.ui-timer-state` («En marcha», «En pausa», «Sin iniciar», today's words; running starts
     with the static `span.ui-timer-dot`, aria-hidden, sage `action-primary` fill, no animation —
     product owner, Q4) and the time
     `p.ui-timer-time` with `role="timer"` and `aria-label` (Fraunces, `tabular-nums`, `--text-hero`,
     `--text-hero-mobile` below 768 px, `line-height` 1.2, `overflow-wrap: anywhere`). The caller
     formats the time.
   - `ActionBar({children})`: `footer.ui-action-bar`, sticky at the bottom offset by the safe area
     (`bottom: calc(var(--space-sm) + env(safe-area-inset-bottom))`), `z-index: var(--z-sticky)`,
     raised (`surface-raised`, `--shadow-raised`, radius `2xl`), its actions in equal columns
     (`grid-auto-flow: column`, `grid-auto-columns: minmax(0, 1fr)`) at every width.
   - `Checkbox({label, ...input})` (product owner, Q3): `label.ui-checkbox` with the text first and a native
     `input.ui-checkbox-input` drawn as a 24 px carved box with a `border-strong` outline, checked in
     `action-primary` with an `on-action` tick; the label is the target, `min-height:
     var(--control-height)`; focus ring as the controls.
   - `Figure({label, value, missing})` (Q5): `div.ui-figure` holding `dt.ui-figure-label`
     (`text-secondary`, label size) and `dd.ui-figure-value` (Fraunces, `tabular-nums`,
     `--text-title`, `overflow-wrap: anywhere`), placed inside the caller's `dl`; `value` is one
     text («5,20 km», «150 ppm»), and when it is null the dd shows the caller's `missing` text
     («Sin registro») with `ui-figure--empty`. Grids keep the caller's `dl` class for layout; cells
     are divided by `border-subtle`, no fill (no carved surface inside the carved card).
   - `Callout` gains `level?: 2 | 3`: the title renders as that heading instead of a paragraph
     (alerts that hold a heading today keep it).
   - `Field`, `Select`, `Textarea`, `NumberField` (one change in `FieldFrame`, done here for all four
     so T13 does not repeat it): the error is the alert's own text (`p.ui-field-error` with the icon
     and the text node, no inner span), so the message element is the alert named by
     `aria-describedby`; a caller's `aria-describedby` is merged, not overwritten (caller ids first,
     then unit, hint and error); an optional `errorId` fixes the error's id. No test reads the span.
   - `ActionBar` padding is `var(--space-sm)` on every side (bottom adds nothing: the bar sits
     above the safe area through `bottom`).
2. **Buttons and links.** Every raw button becomes `Button` (one primary per card or section,
   secondary by default, tertiary for low emphasis, danger for destructive), every standalone link
   `ButtonLink`; the only plain text links left are the exercise names in the library rows and
   «Ver sesión» inside the best-set sentence of the exercise detail (44 px inline-flex rules in
   `exercises.css`). «Registrar cardio» in the hero is a secondary `ButtonLink` (DSN-028). Reorder
   arrows (Subir / Bajar) are quiet `IconButton`s with their current names; «Quitar» stays a
   tertiary text button (never an icon-only destructive action).
3. **Cards.** `Card` (carved) wherever the element is a section, div or list; lists are `Card
   as="ul|ol"` with rows divided by `border-subtle`. Groups that must stay fieldsets (an exercise of
   the strength logger, disabled together and read with `closest('fieldset')`; the editor's targets
   step) draw the same carved recipe in the area CSS. No carved surface inside another: the cardio
   entries are flat groups divided by a rule so the carved `Timer` is not nested.
4. **Fields.** `Field` (text, search, `inputMode="numeric"` for integers, `inputMode="decimal"` for
   the cardio targets, as today), `NumberField` for the set weight, `Select`, `Textarea`,
   `RadioGroup` (routine kind, wrapped in `div.routine-kind` for its margin), `Checkbox` for a
   completed set. Messages go through `error` (the alert, linked). In the manual form the duration
   message is the hours field's error with a fixed `errorId`; minutes is `aria-invalid` and
   `aria-describedby` that id, so both fields stay linked as today and `car` 170–172 still reads
   hours' `aria-describedby` equal to the message id (hours has no hint). The area's label rules
   go (`.session-set label` base rule, `.routines label`, `.cardio-form label`, `.cardio-editor
   label, .cardio-review label`, `.session-header-name, .session-save-routine label`,
   `.routines .routine-kind label, .exercise-sheet fieldset label`): they would stretch the shared
   labels and RadioGroup options. The set row aligns its cells (`.session-set > *`); the pinned
   600 px `.session-set label` font size stays.
5. **Feedback.** Errors and conflicts are `Callout`s (error or caution, `alert`, `level` where a
   heading exists today, «Reintentar» / «Volver a cargar» secondary, «Iniciar sesión» a
   `ButtonLink`). The pinned shell.css text-link rule becomes `:where(.shell-content [role=alert] a,
   .body-dialog a, .shell-content section > a)` with the same declarations: specificity 0, so plain
   links in alerts and sections still get 44 px and their padding while `ButtonLink`s keep theirs
   (`:not(.ui-button)` would put a `.ui-*` class in shell.css, which the lock rejects; the probe
   shows the `:where()` group is one selector, lock-clean). Status notices status notices are an info `Callout` inside the existing `role="status"`
   wrapper so the status text stays exact. Page-level load errors keep their `section role="alert"`
   with the h1 and get a `ButtonLink` or `Button`.
6. **Segmented controls.** Entreno's Rutinas / Sesiones is `Segmented` (links, «Secciones de
   Entreno») inside `shell/SegmentedControl.tsx`; the cardio modes are `Segmented` (buttons, «Modo de
   registro»). The library filters are two rows of selectable `Chip` groups (product owner, Q1).
7. **The cardio logger (CAR-048).** `CardioStopwatch` takes `active` and mounts `FocusedFlow` only
   while active; `CardioLogger` passes `mode === 'cronometro'`, keeps the hidden mount (the stopwatch
   keeps its state) and leaves the focused view in Manual. The editor (`section.cardio-editor`) and
   the strength logger (`section.session-logger`) are page-level sections, not Cards: the cardio
   entries are flat fieldsets with a top rule holding the carved `Timer`, and the strength
   exercises are carved fieldsets. One primary per section: each entry fieldset is its own section
   (its Iniciar / Pausar / Reanudar), the ActionBar holds the page's Terminar, and nothing else in
   the editor is primary. `CardioEntryCard` shows the `Timer`
   (running, paused or idle from the server marks) and a primary Iniciar / Pausar / Reanudar. The
   editor's finish actions and the strength logger's are an `ActionBar` (Terminar primary, Descartar
   danger); at 390 px the bar spans the 358 px of content (the section adds no padding), its 8 px
   padding leaves 342 px and the 8 px gap two 167 px columns, enough for «Terminar sesión» with the
   primary padding (about 163 px). The manual form drops its repeated h2 «Registrar cardio» (product owner, Q2).
8. **Strength logger.** Each set row keeps its labelled group and the 4-column grid
   (`auto minmax(0, 1fr) minmax(0, 1fr) auto`): «Serie N», `NumberField` «Peso, kg», `Field`
   «Repeticiones» (numeric), `Checkbox` «Completada» (`aria-label` «Marcar serie N como
   completada»). At 390 px the row fits: 326 px inside the carved fieldset, two 12 px labels (Serie 1, Completada) of
   about 45 and 65 px, three 8 px gaps, two fields of about 96 px. «Repetido» is a caution `Badge`.
   `FinishSummary` shows compact `Stat`s (Duración, Series completadas, Volumen) and records as a
   carved list.
9. **Hero and Entreno.** The hero is a carved `Card` with one primary: Empezar (latest routine) or
   Crear rutina (no routine) or Entreno libre (routines failed to load); the rest secondary. The
   draft card's «Continuar sesión» is a primary `ButtonLink`. `StartRoutine` takes `variant`
   (primary by default; secondary in list rows); `StartFree` keeps `primary`. The page order stays
   h1, hero, `WeekSummary` (T09's card), segments, list.
10. **Routines, exercises, history.** As decisions 2–5; badges are `Badge` inside the pinned
    `span.routine-badge` / `span.history-kind`; the routine editor's steps keep their texts and
    buttons (Continuar a … primary, Volver a … secondary, Guardar rutina primary submit). Archivar
    stays without confirmation (D13). The three stat grids use `Figure` (Q5).
11. **Stylesheets.** `sessions.css`, `routines.css`, `exercises.css`, `history.css` rewritten one
    declaration per line (D06), lock-clean (no control element selector, no class of a raw control,
    no `.ui-*`, no control token): layout, the carved recipe of decision 3, figures, text colours only
    `text-*`, `action-text`, `attention-text`; nothing on `surface-sunken` except the empty
    `.cardio-skeleton` block; no literal `z-index`; no fixed width of 100 px or more; no sideways
    scroll (no `overflow-x` or `overflow` of `auto`/`scroll`, and `white-space: nowrap` only on the
    «Serie N» cell, `.session-set > span`). Dead rules are
    deleted with the tests that read them (below). `.segmented-control` is dead once Entreno uses
    `Segmented`: its three shell.css rules go too.
12. **Lock.** Each phase removes the entries of the files it makes clean; the list gains none. 22
    entries leave.
13. **Finding (after the plan closes, before implement).** One fitos-docs finding for DESIGN.md:
    (a) «Badges, chips, and status» names chips for selectable filters while «Navigation and
    segmented controls» forbids a second row of pills; Entreno's library uses two chip rows (Q1);
    (b) «Components» lacks `Checkbox` (Q3) and `Callout`'s heading title; (c) «Timer» should name
    the static running dot, no pulse (Q4); `Figure` (Q5) joins the component list.

### New tests

- `car.test.tsx` `the_stopwatch_reads_as_a_running_timer` (frozen, CAR-048): inside `Shell`, a cardio
  draft with Correr running and Caminar paused. In Correr the `timer` «Tiempo de Correr» is inside
  `.ui-timer.ui-timer--running`, the frame holds «En marcha» whose element contains `.ui-timer-dot`;
  in Caminar the frame is `--paused`, shows «En pausa» and has no dot; `ui.css` gives `.ui-timer-time`
  `var(--font-display)` and `tabular-nums` and `.ui-timer` `--surface-card` with `--shadow-carved`.
  While the stopwatch shows, the shell is focused and the bottom bar absent; after pressing «Manual»
  the shell is not focused and «Navegación inferior» is present; back on «Cronómetro» it is focused
  again, the running time is still shown and `sessions.draft` was requested once in all (the
  stopwatch was not remounted). Fails at base (no `.ui-timer`; Manual stays focused).
- `entreno-design.test.tsx` `entreno_follows_the_v3_recipes` (owned, DSN-028 contribution): the hero
  has one `.ui-button--primary` and «Registrar cardio» is an `a.ui-button.ui-button-link`
  (secondary); the strength logger's Terminar and Descartar sit in `footer.ui-action-bar` (primary,
  danger) and `ui.css` makes it sticky, raised, at `--z-sticky`, offset by
  `env(safe-area-inset-bottom)`; every button, link and field rendered by every DSN-028 screen —
  the hero, Rutinas, Rutinas archivadas, a routine detail, the routine editor, the library, an
  exercise detail, the strength logger and its finish summary, the cardio editor, the manual form
  and its «Cardio guardado», the history and a session detail — is a ui control (`ui-button`,
  `ui-icon-button`, `ui-chip`, `ui-segmented-option`, `ui-checkbox-input`, `ui-control`) or one of
  the two 44 px text links; the stat grids are `Figure`s; and the four area stylesheets colour text
  only with text roles, put nothing on `surface-sunken` but the skeleton, have no `overflow-x` or
  `overflow: auto|scroll`, no `white-space: nowrap` but `.session-set > span`, no literal
  `z-index`, no `.ui-*` selector and no width of 100 px or more. Fails at base.
- `ui.test.tsx` (owned): `a_checkbox_shows_its_label_and_state` (label first, checked state, disabled,
  and `.ui-checkbox` `min-height: var(--control-height)`), `the_action_bar_lays_out_its_actions`,
  `a_callout_title_can_be_a_heading`, `a_figure_reads_as_a_term_and_its_value` (dt/dd in the
  caller's dl, the caller's missing text), `a_field_error_is_the_alert_itself`, and
  `a_field_keeps_the_callers_description` (Field, Select, Textarea and NumberField merge a caller's
  `aria-describedby`; `errorId` fixes the error id).

### Pinned assertions that change (each forced as stated, each new check at least as strong)

| Where | Old | New | Forced by |
| --- | --- | --- | --- |
| `car` 500–508 | >20 `.cardio-` rules; a 44px `min-height` in them | the cardio layout rules that stay (`.cardio-pair` two columns from 768 px, `.cardio-stats` grid) plus a render check that every button and field of the editor and the manual form is a ui control and `ui.css` gives `.ui-button`/`.ui-control` `min-height: var(--control-height)` (44 px in `scale.css`); colour, width, `var()` and `@media (min-width: 768px)` checks kept | lock (control rules leave the area) and dead-CSS rule |
| `car` 597, `ses` 139 | Terminar class contains `session-finish-primary` | class contains `ui-button--primary` | lock: no class on a raw control; ui components take no class |
| `car` 604, `ses` 153 | `.session-finish .session-finish-primary` uses `--action-primary` | `.ui-button--primary` in `ui.css` uses `--action-primary` and Terminar carries it | same |
| `car` 605 | `.cardio-clock` line-height 1.2, overflow-wrap anywhere | `.ui-timer-time` in `ui.css` with both | CAR-048 (the timer) and dead-CSS rule |
| `car` 606, `ses` 154, 159 | `.session-finish` sticky with its padding; two columns at ≤600 px | `.ui-action-bar` sticky, bottom offset by `env(safe-area-inset-bottom)`, `--z-sticky`, equal columns at every width | DSN-028 (the finish actions float above the content and the safe area) and dead-CSS rule |
| `ses` 126–136 | labels are direct children of the set group, 3 `:scope > label`, alert inside the weight label | 3 direct cells (two `.ui-field`, one `.ui-checkbox`), each holding its label text and control; the checkbox label starts with «Completada»; the weight alert inside the weight field | lock (raw inputs) and DESIGN «Inputs and forms» (one Field wrapper) |
| `ses` 152, 156 | `.session-set-done` and its `input`; `.session-set input:not([type=checkbox])` width 100% | `.ui-checkbox` alignment and `.ui-control` width 100% in `ui.css` | lock (input selectors) and dead-CSS rule |
| `rtn` 165–167, 169; `exc` 391–392 | `.exercise-picker`, `.exercise-sheet` sizes and a safe-area value in routines.css | render checks that the picker («Elegir ejercicio de cardio», `rtn` 218) and the exercise sheet («Crear ejercicio», rendered in the `exc` 388 test) are `.ui-dialog-surface` sheets; `ui.css` `.ui-dialog-surface` has `overscroll-behavior: contain` (top-level rule) and, below 768 px, `max-height` within `100dvh` and `padding-bottom` with `env(safe-area-inset-bottom)` | finding F90fb (product owner) |
| `rtn` 224, 225 | exact `.routines button, .routines a` 44 px; `.exercise-picker .picker-create` | the create action is a `ui-button` (44 px from `--control-height`); `.picker-body` grid with its gap | lock and finding F90fb |
| `rtn-lifecycle` 216–226 | text vs background of the button with tokens and routines.css | tokens and `ui.css` injected; `color` still differs from the button's `backgroundColor`, which is asserted transparent, so the text is compared with the `.ui-dialog-surface` background actually behind it, ≥4.5 in both themes (probe: 5.71 light, 7.31 dark) | finding F90fb |
| `his` 66, its 44 px clause only | a 44px `min-height` in history.css | the history buttons and links are ui Buttons; `.ui-button` `min-height: var(--control-height)`; the rest of line 66 (`overflow-wrap: anywhere`, `@media (max-width: 767px)`, tokens) and line 65 stay, so history.css keeps both | lock and dead-CSS rule |
| `nav.test.tsx` 346–387 | routines.css `.routines a`, `.routines button` (and the exact rule, 358); sessions.css text-link rule; history.css `.history a`; shell.css `.segmented-control a`; shell.css `.shell-content [role=alert] a, .body-dialog a, .shell-content section > a` | those entries leave, except the shell text-link entry, which reads the same group as `:where(…)` with the same 44 px and padding (decision 5); `.ui-chip--selectable` joins T09's `--control-height` list; T09's block that the Progreso sheets style no `a`, `button` or `select` extends to sessions.css, routines.css and history.css and to exercises.css outside its two text-link rules, which join as an entry (`.exercise-row h2 a, .exercise-best a`, 44 px); the rendered RoutineDetail buttons are `ui-button`; T09's `--control-height` checks of `ui.css` stay | lock and dead-CSS rule (narrowed to the plain text links that stay, as T08; the shared-control check as T09) |

Kept as they are: `ses` 117–120, 155, 157, 158 (the set grid and its 600 px block); `rtn` 168, 170–173;
`rtn-lifecycle` 230–243; `exc` 388–390, 393; `his` 62–65 and the rest of 66; `nav.test.ts` segment
markup; every
role, name and text query.

## Impact and regression

Readers of the area: `car`, `ses`, `session-logger`, `session-conflict`, `draft-start`, `rtn`,
`rtn-lifecycle`, `routine-list`, `routine-editor`, `routine-a11y`, `exc`, `his`, `his.test.ts`,
`session-history`, `session-detail`, `focused-flow`, `nav.test.tsx`, `nav.test.ts`, `acc.test.tsx`,
`ai-actions.test.tsx`, `trp.test.tsx` (Entreno page), plus `ui`, `ui-catalog`, `consistency`,
`design-system`, `style-helper`. The `FieldFrame` change touches every Field user (Progreso,
Nutrición, the exercise sheet, Comunidad's report sheet); no test reads the inner span, and callers
that pass no `aria-describedby` get the same ids as today. Phase `components` is checked with the
full suite. Implementation runs `--full-suite`, `tsc --noEmit`,
a production build and a `next start` smoke on a spare port, and shows the new tests fail at base.

## Phase components

`Timer`, `ActionBar`, `Checkbox`, `Figure` (decision 1) with `TIMER_STATES` in `variants.ts`, exports,
`ui.css` rules, catalog specimens (every Timer state; Checkbox checked, unchecked and disabled;
Figure with a value and empty, inside a `dl`) and their `ui-catalog` rows; `Callout` `level`;
`FieldFrame` (error as the alert's own text, merged `aria-describedby`, `errorId`); the six owned
ui tests. Nothing in the area changes yet.

## Phase loggers

Cardio logger, stopwatch, entries, review, saved summary (`Figure`s in `dl.cardio-stats`) and manual
form; strength logger, finish
summary and unsaved list (decisions 2–8): `Segmented` modes, `Timer`, `ActionBar`, `Field`s,
`Checkbox`, `Callout`s, `Card`s, the focused view only while the stopwatch is active, the manual
form without its h2. `sessions.css` loses the logger and cardio control rules (`.cardio-modes`,
`.cardio-form`/`.cardio-entry`/`.cardio-review` field rules, `.cardio-save`, `.cardio-primary`,
`.cardio-clock`, `.cardio-state`, `.session-set` input and checkbox rules, `.session-finish*`,
`.session-conflict`, `.session-save-routine`, `.session-header-name` and the label rules of decision
4) and gains the carved fieldset, the flat entries and the cell alignment of the set row. The
grouped text-link rule (`… .session-card a, …, .session-summary a`) and the `.session-summary`
selector inside it stay untouched until `hero`, so `nav.test.tsx` 351 stays green. Adds the frozen CAR-048 test and the
`car`/`ses` revisions of the table. Removes 8 entries (the five Cardio files, FinishSummary,
SessionLogger, UnsavedChanges).

## Phase hero

`EntrenoHero` (carved `Card`, one primary, «Registrar cardio» `ButtonLink`), `DraftCard`
(`ButtonLink` primary), `StartFree` and `StartRoutine` (`Button`, `variant`), Entreno's
`SegmentedControl` on `Segmented`; in shell.css the three `.segmented-control` rules are deleted and
the pinned text-link group becomes `:where(…)` (decision 5).
`sessions.css` loses `.sessions button, .session-start` and its
focus and disabled rules, `.session-free`, `.session-hero .session-start` and the sessions
text-link rule, and becomes lock-clean. `nav.test.tsx` drops the sessions.css entry and
`.segmented-control a` from the shell.css entry, reads the shell text-link group as `:where(…)` in
the entry and in `textLinks`, and adds sessions.css to the no-`a`/`button`/`select`
block. Removes 3 entries (StartFree,
StartRoutine, `sessions.css`).

## Phase routines

RoutineList, ArchivedRoutines, RoutineDetail, RoutineEditor, plus the class hooks of ExercisePicker
(`picker-body`, list, notice as `Callout`) and ExerciseSheet (notice as `Callout`) (decisions 2–5,
10). `routines.css` loses every control rule, `routine-primary`, `routine-danger`,
`routine-library-link` and the dead `.exercise-picker*`/`.exercise-sheet*` rules; it keeps
`.routine-editor` (48rem), `.routine-kind`, `.routine-detail-*`, `.routine-badge` and the shared
hooks the exercise screens still use until the next phase. Revises `rtn` 165–169, 224–225,
`exc` 391–392, the `rtn-lifecycle` contrast test and the routines entries of `nav.test.tsx` (routines.css
joins the no-`a`/`button`/`select` block; the rendered RoutineDetail buttons are `ui-button`).
Removes 5 entries.

## Phase exercises

ExerciseLibrary (search `Field`, two `Chip` groups, carved list rows, `Badge`, Restaurar secondary,
Crear ejercicio primary) and ExerciseDetail (`Figure`s in `dl.exercise-figures`, carved cards, Restaurar / Editar /
Eliminar, `Callout`s); `exercises.css` rewritten with the two 44 px text-link rules; the shared
routines.css hooks that become dead are deleted. `nav.test.tsx` gains the exercises.css entry and
checks that no other exercises.css rule styles an `a`, `button` or `select`; `.ui-chip--selectable`
joins the `--control-height` list.
Removes 3 entries.

## Phase history

SessionHistory (week groups as carved lists, `Badge` in `span.history-kind`, figures, «Ver sesión»
tertiary `ButtonLink`, «Cargar más», `Callout`s) and SessionDetail (stats per Q5, carved entry and
exercise lists, «Eliminar sesión» danger), the stats as `Figure`s in `dl.history-stats`;
`history.css` rewritten (it keeps a 767 px rule and `overflow-wrap: anywhere`). Revises the 44 px
clause of `his` 66; `nav.test.tsx`
drops the history entry and adds history.css to the no-`a`/`button`/`select` block (its px-width check
stays). Removes 3 entries.

## Phase design

The owned `entreno-design.test.tsx` (DSN-028 contribution) over the finished area; the lock list
holds no T10 entry. Its stylesheet reads build each `app/` path inside the `readCss` call (T01
guard).
