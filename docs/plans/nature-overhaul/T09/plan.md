# Plan T09 (fitos-web): Progreso: chart family, two-column desktop and the weight goal

Proposal `nature-overhaul` (frozen), base `6fcdf1d` (web T01–T08 integrated). Cases: DSN-015, DSN-016,
DSN-017 (manual; automated contribution), BDY-018 and BDY-021 (contract, web half), BDY-023, BDY-024,
BDY-017 (manual; contribution), NAV-049 (Progreso concept) and DSN-027 (manual; contribution).

Sources: DESIGN.md v3.0 («Data visualization», «Buttons», «Meters», «Inputs and forms», «Dialogs and
sheets», «Navigation and segmented controls», «Feedback», «Charts», «Tables and lists», «4.
Progress»); decisions D10, D12, D19, D21, D22; the frozen contract `progress-api.md` «Weight goal»
(`d6e23f3`, already the web copy and lock since T07); mockup 04 v2
(`assets/design-overhaul-inventario/maquetas/04-progreso-graficos.html`); the T04–T08 plans; and the
product owner's rule of 2026-12-13 (finding `fitos-web-T05-F90fb6dcb7a164735b5997d31bfcfbe69`, T08
decision 11a): **dead CSS that existing tests read is deleted by the screen task that migrates the
screen, which revises those tests.**

No persisted data, backend or contract change (`changes_data: false` everywhere). No Recharts, no
Stitch, no range selector, no projection. The Docker stack is not touched. No prototype: code, tests,
specs, contract and mockup were read, plus a read-only probe of the consistency check on a copy of the
base.

Revision 2 (after review of operation a1ed220bbfcb4e3b): chart props kept (decision 2); lock entries
removed in the phase that migrates each file, with consistency, design-system and style-helper in
those phases; 44 px for «Ver datos» and every shared control in the nav check; the carved well;
focus targets and `busy` in the goal sheet; DSN-016's Hoy basis; the complete deviation and new-copy
list; the product owner's answers (decision 0). Revision 3 (re-check of 4b943893be4f4f73): the span
rule of the progression change (decision 16) and its unit test.

## Product owner's answers (2026-12-13)

- **Q1.** «Quitar meta» removes the goal from the sheet without a ConfirmDialog, as in mockup 04 v2;
  the deviation from DESIGN.md «Buttons» (a danger action is followed by a ConfirmDialog) is recorded
  in the concept-03 manifest and the fitos-docs finding.
- **Q2.** The Progreso › Entreno week block keeps «Entreno», has no buttons and adds the ring;
  recorded as a deviation.
- **Q3.** Both browser-computed figures are included under fixed rules: the volume change in percent
  is omitted when the previous week has no volume, is an integer with «+» or «−» (U+2212) and «0 %»
  when equal; the progression change needs at least two points, is in the member's unit and names the
  real span of the points, «+N kg en M semanas» (M from the first to the last point), not the
  mockup's fixed «12 semanas»; recorded as a deviation from the mockup.

## Audit (base 6fcdf1d)

- **Route.** `app/app/progreso/page.tsx`: h1 «Progreso», `ProgressSegments` (shell
  `.segmented-control`), then `Body` or `div.training` (`WeekProgress`, `Records`,
  `ExerciseProgression`, `WeeklyVolume`, `CardioProgress`). `WeekSummary` (in `app/progress`) is
  mounted by `/app/entreno`.
- **Lock.** 11 T09 entries (`progress/Body`, `BodyHistory`, `CardioProgress`, `ExerciseProgression`,
  `Records`, `WeekProgress`, `WeekSummary`, `WeeklyVolume` `.tsx`; `body.css`, `progress.css`,
  `training.css`) with 24 violations: 11 `<button>`, one `<select>`, and `button`/`select` selectors
  plus `.body-primary` in the three stylesheets.
- **Charts.** `app/progress/LineChart.tsx`/`BarChart.tsx`: own SVG in a fixed 640×220 viewBox
  (`meet`), axis marks that are not round, raw circles and a `<polyline>` trend or progression;
  `ChartAxis.tsx` the HTML axis with its sizer; `DataTable.tsx` `details.body-data` (Body keeps its own
  copy); rules in `training.css` (`.bar-chart*`) and `body.css` (`.body-chart*`, `.body-data*`). No
  point value, no motion, no goal line. `app/ui/chart.ts` has `linearScale`, `smoothPath` (T07).
- **Goal.** `WeightGoal` and `summary.goal` are read and validated (T07); there is no client for `PUT`
  or `DELETE /body/goal`; Cuerpo shows no goal. `formatGoalWeight` gives «77,0 kg» / «169,8 lb».
- **Pinned constraints** (bdy, trp, progress-view, his, nav.test.tsx, acc, progress-api, hoy, all read):
  own-text matches («78,4 kg», «−1,4 kg», «172,8 lb», «80 kg» in the hero and the weight table;
  history weight, «Cintura 84,0 cm» and note as separate elements); the region, image and caption
  names; 6/3/3 circles, one progression `<polyline>` of `x,y` pairs, 12 `rect`; no `svg` in Cuerpo
  without measurements, in the empty cardio block or the volume «not enough data» state; no button in
  the Progreso week block, `getByText('2')`, `Sesiones` + «2»; cardio axis «1 h 40 min», «50 min»,
  «0», axis → svg order, two dates, no `svg text`; `Racha más larga4 semanas`; the props `points`,
  `label`, `describedBy`, `format`, `connect` used by `entreno_in_progreso_works_at_three_widths`.

## Decisions

0. The product owner's answers above.
1. **Chart family in `app/ui/Chart.tsx`** (client). `LineChart`, `BarChart`, `DataTable` are exported
   from `app/ui` (catalog specimens and rows); `ChartAxis` is exported from the module only (trp
   renders it); the frame and tooltip (DESIGN's `ChartFrame`, `ChartTooltip`) are internal.
   `chart.ts` gains `roundTicks`. Root classes `ui-line-chart` / `ui-bar-chart` with the frame class
   `ui-chart`, and `ui-data-table`. The old `app/progress` chart files go in phase entreno.
2. **Props.** The 08ab props stay: `points` (`{date, value}`), `label`, `describedBy`, `format`
   (axis labels and the tooltip value), `connect` (LineChart). New optional props: `trend`, `goal`
   (`{value, label}`), `unit` (appended to the tooltip value), `formatDate` (tooltip date, default the
   existing short date) and, for bars, a per-point `text` that replaces the tooltip value (cardio
   weeks without a record read «Sin registro»). Axis labels keep no unit, as today («80,0»), so the
   pinned `getByText('80 kg')` stays unique.
3. **Frame and carved well.** Inside the carved card the chart sits in a carved well
   (`surface-card`, `--shadow-carved-sm`, radius `lg`, small padding; DSN-R07, DESIGN «Charts»,
   mockup `chartwell carved`). In the well a grid `"axis plot" ". dates"` (`max-content minmax(0,
   1fr)`, the 08ab gutter contract): `ChartAxis` (HTML labels at the tick heights, sizer, caption
   size, `aria-hidden`), the `svg` (role `img`, the caller's name and `aria-describedby`,
   `tabIndex=0`, `touch-action: pan-y`, width 100 %, height auto), an overlay in the same cell (goal
   label, direct label, tooltip, no pointer events) and the two end dates. A `ResizeObserver` on the
   svg sets the viewBox width to its width (640 until measured and in jsdom) with a fixed height
   (line 200, bars 180, compact 160): the plot fills the well at every width and draws 1:1; every
   label is HTML at its real size.
4. **Scales.** x: dates from the first to the last value (bars: equal slots), inset by the dot radius,
   so the first and last points sit at the plot's ends under the two dates. y: `roundTicks(lo, hi,
   {fromZero})` gives `t0, t0+s, t0+2s`, `s` the smallest of 1, 2, 5 × 10ⁿ with `t0 = ⌊lo/s⌋·s` (0
   for bars) and `t0+2s ≥ hi`; a flat series is widened around its value; the goal is in the domain,
   so its line is inside the plot. A 100-minute cardio week gives 0, 50, 100 (pinned labels kept).
5. **Marks.** Raw points: dimmed `text-secondary` dots, the last highlighted by class and radius (no
   extra circle). `trend`: series 1, smoothed path in `action-primary` with a light area and the direct
   label «Tendencia» (raw points are drawn beside it). `connect`: series 1 as a `<polyline>` of
   straight segments (progression, waist: sparse real values, not a trend). `goal`: dashed `attention`
   line, label «Meta 77,0 kg» in `attention-text`. Bars from zero, the current one full, the others
   lighter. Series marks carry `data-series` (at most four; each chart here draws one). Colours only
   through `ui.css` token rules.
6. **A point's value** (DSN-015). Pointer move and pointer down (mouse, pen, touch) pick the nearest
   point by x; on the focused chart ArrowLeft/ArrowRight move one point and stop at the ends, Home/End
   go to the ends, the first arrow with nothing shown picks the last point; Escape (also via a document
   listener while shown), pointer leave and blur hide it. The point gets a guide and the active class;
   the tooltip is raised (`surface-raised`, `--shadow-raised-sm`), value in Fraunces and date in
   `text-secondary`, placed in percent with its edge flipped near the sides, on `--z-tooltip`,
   `aria-live="polite"`.
7. **Summary and table.** Each chart card keeps its visible summary (`describedBy`) and a
   `DataTable`: `details` «Ver datos» whose `summary` has `min-height: var(--control-height)` (44 px,
   as `.body-data summary` today), caption, `th scope="col"`, `td data-label`, header in
   `surface-muted`, rows ≥ 44 px, tabular figures; below 768 px stacked label/value rows, never
   horizontal scroll.
8. **Motion.** Stroke draw (`--duration-draw`) and bar growth (`--duration-grow`), `--ease-out`, only
   in `@media (prefers-reduced-motion: no-preference)`.
9. **Goal client.** `bodyApi.setGoal(kg)`: `PUT /api/body/goal {weight_kg}` with CSRF, validates
   `{weight_kg, start_kg, set_on}`; `bodyApi.removeGoal()`: `DELETE`, 204. Errors as `BodyError`
   (`no_measurements` 409, `invalid_goal` 422 with fields).
10. **Cuerpo.** h2 «Cuerpo» stays as `.sr-only`. Loading keeps its status line; errors are a
    `LoadError` (error `Callout` with alert; secondary «Reintentar» or `ButtonLink` «Iniciar sesión»).
    No measurements: carved `Card` «Registra tu primer peso», existing text, primary «Añadir peso»
    without icon, no goal offered. Otherwise `div.body-columns` (two columns `minmax(0, 1.25fr)
    minmax(0, 1fr)` from 1024 px):
    - **`WeightCard`** (column 1; carved `Card` section «Peso», h3 eyebrow): nested section «Último
      peso» with the hero `Stat` (value «78,4 kg» as one text node, pill «−1,4 kg», caption the date
      and waist), «Cambio de la tendencia en 90 días · media de N días» or «Sin cambio todavía»; goal
      box: «Sin meta de peso» + tertiary «Fijar meta», or the goal `Meter` («Meta 77,0 kg», value the
      server's progress or 1 when reached, `goal`, text «Faltan 2,3 kg» / «Meta alcanzada») and, until
      reached, «Partida 81,9 kg · 14 sept» / «53 %»; the weight `LineChart` (points, trend, goal) with
      its summary plus «Meta 77,0 kg: faltan 2,3 kg.» or «Meta 77,0 kg alcanzada.» and its
      `DataTable`; actions primary «Añadir peso», secondary «Editar meta» with a goal.
    - **Column 2:** waist card (with `waist_chart`; compact `Stat` latest waist, pill the change over
      the window, `LineChart connect`, summary, table) and history (carved `Card` «Historial», list of
      `ListRow`s: title the date, detail weight / waist or «Sin cintura» / note as separate spans,
      quiet `IconButton`s «Editar el registro del …» and «Eliminar el registro del …»).
    - `MeasurementSheet.validate` takes its weight parsing from a shared `parseWeightInput(text,
      unit)` in `body-format.ts` (same messages and results).
11. **Goal sheet** (`GoalSheet.tsx`). Shared `Sheet` «Meta de peso» (bottom sheet below 768 px) with
    `NumberField` «Meta» in the member's unit (decimal keypad, comma, unit inside), the mockup's hint
    (latest weight as future start, or the kept start and its date), «Guardar meta» (primary, submit),
    «Quitar meta» (danger, with a goal, no confirmation per decision 0), «Cancelar». Validation as the
    measurement weight (required, number, one decimal in the typed unit, 20,0–500,0 kg / 44,1–1.102,3
    lb); kg sent via `toKgRounded`. The sheet is `busy` (actions disabled, no second submit) while the
    PUT or DELETE is pending. Outcomes, each with its focus target after the summary reloads (the
    opener may have unmounted): saved or changed → «Editar meta»; removed → «Fijar meta»; `409
    no_measurements` → sheet closes, reload, «Añadir peso» of the empty card; `422` → field message,
    focus stays in the sheet; other failures → error `Callout` in the sheet; Cancelar/Escape → the
    opener (Dialog default).
12. **Entreno.** `div.training-columns` (from 1024 px: week, volume, cardio | records, progression;
    that order below). `ProgressSegments` is the shared `Segmented` (links) in `div.progress-segments`.
    Carved `Card` sections with their existing headings:
    - `WeekProgress` «Entreno» (decision 0): week range, `Ring` «Sesiones esta semana» («2 de 3
      sesiones», figure «2/3») when the target loads, `dl` Sesiones «2» / Volumen, `TargetReadout`;
      empty text with tertiary `ButtonLink` «Ver entrenos»; errors `LoadError` «Actualizar progreso».
    - `Records`: carved list of `ListRow`s — exercise (title name, detail «100 kg × 8 repeticiones · 1
      dic 2026»), «Mejor sesión» (detail routine · date, value «10.500 kg»), «Racha más larga» (value
      «4 semanas», no detail).
    - `ExerciseProgression`: shared `Select` «Ejercicio», compact `Stat` (last top set, pill «+N kg en
      M semanas» per decision 0), `LineChart connect`, summary, table; the «not enough data» note stays.
    - `WeeklyVolume`: compact `Stat` this week's volume, pill the percent change (decision 0), caption
      «Esta semana frente a la anterior · fuerza»; `BarChart`, summary, table.
    - `CardioProgress`: three compact `Stat`s (sessions, duration, distance; «sin registro» when
      missing) in a grid that wraps at 390 px (`repeat(auto-fit, minmax(6rem, 1fr))`), existing note, `BarChart`, table; empty: existing text + `ButtonLink` «Registrar
      cardio» (no icon); error: `LoadError` «No se ha podido cargar el cardio» with the existing detail.
    - `WeekSummary` (Entreno page): carved `Card` «Resumen semanal», `dl`, `TargetReadout`, tertiary
      `Button` «Editar objetivo» (still the sheet's opener), errors `LoadError` «Actualizar resumen».
      Its layout on Entreno is T10's.
13. **Stylesheets.** `body.css`, `training.css`, `progress.css` rewritten one declaration per line
    (D06) and lock-clean: layout only, text coloured only with `text-*`, `action-text`,
    `attention-text`, nothing on `surface-sunken`, no horizontal scroll, no fixed width over 390 px.
    `.target-readout` stays (Hoy). `ui.css` gains the chart, well and table rules and `overflow-wrap:
    anywhere` on `.ui-list-row-title, .ui-list-row-detail`.
14. **Lock.** Each entry leaves in the phase that migrates its file: cuerpo removes `progress/Body.tsx`,
    `progress/BodyHistory.tsx`, `progress/body.css`; entreno removes the other eight. None added.
15. **Concept** `concept-03.html` (screen `progreso`), generated like concept-02 from mockup 04 v2 on
    the app's tokens and scale, panels `cuerpo`, `entreno`, `fijar-meta`, `editar-meta`,
    `meta-guardada`, `meta-alcanzada`, `sin-meta`, `sin-mediciones`, `anadir-peso`, `loading`, `error`.
    Manifest deviations, each naming DESIGN.md: the acceptance line first; sr-only «Cuerpo»; the
    Entreno week block «Entreno» without buttons or «Días activos», with Sesiones «2» instead of «4 de
    3» (decision 0, pinned 08ab tests); straight progression and waist lines; «Añadir peso» without
    icon (pinned BDY-014 test); «Tendencia» label; Records rows with weight × reps and the long date
    in the detail and no value, and «Racha más larga» with value «4 semanas» and no detail line
    (pinned `trp` text); history actions named «Editar/Eliminar el registro del …» with weight, waist
    and note as separate parts (pinned bdy names); «Quitar meta» without ConfirmDialog against DESIGN
    «Buttons» (decision 0); the progression pill with the real span (decision 0); the new summary
    sentences; the saved, measurement-sheet, loading and error panels the mockup lacks.
16. **New copy** (beyond the mockup and existing app copy): the summary sentences «Meta 77,0 kg:
    faltan 2,3 kg.» and «Meta 77,0 kg alcanzada.» (DESIGN «Charts» asks the summary to name the goal;
    built from the meter's own «Meta …», «Faltan …», «Meta alcanzada»), «Tendencia» as a label (the
    table's existing column name) and the progression change (decision 0). Its span rule
    (orchestrator, applying the product owner's Q3): span = days between the first and the last
    point; under 7 days «en N días» (at least 1, singular «en 1 día»); from 7 days whole weeks
    rounded to the nearest, «en 1 semana» / «en M semanas». So 1 day → «en 1 día», 3 days → «en 3
    días», 7 → «en 1 semana», 10 → «en 1 semana», 11 → «en 2 semanas», 21 → «en 3 semanas». A
    helper `formatSpan(firstDate, lastDate)` in `training-format.ts` implements it.
17. **fitos-docs finding** (after the plan closes, before implementation, non-blocking): (a)
    DESIGN.md generatedConcepts line for `concept-03.html`; (b) «Charts»: `ChartFrame` and
    `ChartTooltip` are internal; straight progression/waist lines; the Hoy Sparkline stays decorative
    as finding `fitos-web-T07-F287edaf2b4494917be1bcb545d9ee3e5` item (2) asks, and DSN-016 is
    verified on that basis; (c) «4. Progress»: the Progreso week block keeps its 08ab content; (d)
    «Buttons»: «Quitar meta» without ConfirmDialog (product owner, 2026-12-13).

### New and changed tests

- `ui-charts.test.tsx` (new): frozen `a_point_shows_its_value_on_hover_touch_and_keys` and
  `every_chart_has_a_summary_and_a_table` (phase checks; the chart set comes from a source scan of
  `app` outside `ui` and `catalog`; Hoy on the basis of finding T07 item (2)); owned
  `the_plot_fills_its_frame_at_every_width` (with a stub `ResizeObserver`; includes the carved well),
  `chart_ticks_are_round_numbers`, `chart_motion_runs_only_without_reduced_motion`,
  `the_data_table_labels_its_cells_and_stacks_on_mobile` (includes the 44 px summary).
- `progress-api.test.ts`: frozen `the_goal_is_set_and_read_from_the_body_summary`, `the_goal_is_removed`.
- `bdy.test.tsx`: frozen `the_goal_sheet_sets_changes_and_removes_the_goal` (with busy and focus),
  `cuerpo_draws_the_goal_and_what_remains`; owned `the_goal_sheet_keeps_its_errors` (422 in the sheet,
  delete failure Callout, 409 closes, reloads and focuses «Añadir peso»); `cuerpo_works_at_three_widths`
  extended for BDY-017.
- `progress-design.test.tsx` (new): `progreso_follows_the_v3_recipes` (DSN-027 contribution).
- `trp.test.tsx`: owned `the_progression_change_names_its_span` (phase entreno): `formatSpan` for 1, 3,
  7, 10, 11 and 21 days, and the progression pill «+N kg en M semanas» rendered from two points.
- `design-gates.test.ts`: frozen NAV-049 test gains the `progreso` states, copy, structure and
  deviations; existing checks unchanged.
- `ui-catalog.test.tsx`: rows `LineChart`, `BarChart`, `DataTable`. `consistency.test.ts`: 11 entries
  removed (cuerpo 3, entreno 8).

### Pinned assertions that change (each forced as stated; names and other assertions stay)

1. bdy `cuerpo_shows_the_figures_the_charts_and_the_history`: `polyline` → `path.ui-chart-trend` with a
   non-empty `d` (DESIGN «Charts» smoothed trend, via DSN-R10/DSN-027 and mockup 04 v2). Circles stay.
2. bdy `cuerpo_works_at_three_widths`: the two `.body-data` media rules are read as `.ui-data-table`
   rules of `ui.css` (DSN-R07 app/ui table; dead-CSS rule).
3. trp imports `LineChart`, `BarChart` from `../app/ui`, `ChartAxis` from `../app/ui/Chart`; the JSX is
   unchanged (decision 2) (DSN-R07).
4. trp `entreno_in_progreso_works_at_three_widths`: `.bar-chart-axis`/`i.bar-chart-axis-size` →
   `.ui-chart-axis`/`i.ui-chart-axis-size`; bar label `/30\.589/` → `/\d{2}\.\d{3}/` plus a check that
   the three ticks are round and cover 30.589 (DSN-017 round ticks); `.bar-chart`,
   `.bar-chart-axis-size`, `.body-chart`, `.body-data thead` → `ui.css` `.ui-chart`,
   `.ui-chart-axis-size`, `.ui-chart-svg`, `.ui-data-table thead` with the same values;
   `.training-records` grid → the records are `ui-list-row` items of one carved list (accepted concept,
   dead-CSS rule); `.training-select select` → `.ui-control` (min-height `var(--control-height)`, width
   100 %) (lock); `.training-card :is(button,a)` → `.ui-button` min-height `var(--control-height)`
   (lock); `.training-records li` overflow-wrap → `.ui-list-row-title, .ui-list-row-detail`; source
   checks of `LineChart.tsx`/`BarChart.tsx` → `app/ui/Chart.tsx` (identifiers include `ChartAxis`, no
   `text` elements, imports `./ui.css`, a `viewBox`, no width ≥ 100 px). Width, 767 px media and hex
   checks stay.
5. trp `the_cardio_block_works_at_three_widths`: same renames (`.ui-chart-dates span`,
   `details.ui-data-table`) and rules in `ui.css` (`.ui-chart-axis` `font-size: var(--text-caption)`
   with `--text-caption: 0.75rem` in `scale.css`, `.ui-chart` grid and areas, `.ui-button` 44 px); exact
   labels, axis → svg order, two dates, no `svg text`, no `style`/hex in `CardioProgress.tsx` stay.
   Forced as 4.
6. trp `chart_axis_gutter_contract_is_pinned`: the four rules read from `ui.css` under the new names.
   Forced as 3.
7. trp `the_progression_is_drawn_as_a_line`, `a_chart_without_enough_data_explains_itself`: progression
   `querySelector('svg')` null → no `svg[role="img"]` (lock: the shared `Select` draws an arrow `svg`).
   The volume region keeps `svg` null.
8. nav.test.tsx `the_interactive_controls_reach_44_px`: the entries `.training-card :is(button,a)`,
   `.body-card a`, `.progress-segments a`, `.week-progress :is(a,button)` (and their `textLinks`) are
   replaced by: `body.css`, `training.css`, `progress.css` have no rule whose selector targets `a`,
   `button` or `select`; and every shared control Progreso uses reaches 44 px through
   `--control-height` (`--control-height: 44px`): `.ui-button`, `.ui-segmented-option`, `.ui-control`
   and `.ui-data-table summary` by `min-height`, `.ui-icon-button` by `width` and `height`. Forced by
   the lock (two rules style `button`) and the dead-CSS rule (the other two lose their elements).

## Impact and regression

Hoy keeps the body summary, `TargetReadout` and `Sparkline`; Entreno keeps `WeekSummary` and
`TargetSheet` behaviour; the catalog gains three specimens. Implementation runs `implement …
--full-suite`, `npx tsc --noEmit`, a production build and a `next start` smoke on a spare port
(`/app/progreso`, `?segmento=entreno`, `/app/entreno`, `/app/design`, `/app/hoy`, a 404), and shows the
new and revised tests failing against the base `app/`. Regression: BDY-014–BDY-017, TRP and cardio,
NAV-014/NAV-044, NAV-048, DSN-R04, DSN-R05, DSN-003/DSN-006.

## Phase goal-api

`setGoal`/`removeGoal` and the PUT answer validator in `body-api.ts` (decision 9), the answer type in
`body-types.ts`; the frozen BDY-018 and BDY-021 tests. Artifact: `progress-api.md` `d6e23f3`.

## Phase ui-charts

`roundTicks` in `chart.ts`; `Chart.tsx` with `ChartAxis`, the internal frame (carved well), tooltip
and measuring hook, `LineChart`, `BarChart`, `DataTable` (decisions 1–8); exports in `index.ts`; chart,
well and table rules in `ui.css` (tokens, one declaration per line, motion only under no-preference);
catalog specimens with `useId` ids and the three `ui-catalog` rows; the four owned chart tests. No
screen changes.

## Phase cuerpo

`Body.tsx`, new `WeightCard.tsx`, `GoalSheet.tsx`, `LoadError.tsx`, `BodyHistory.tsx`,
`MeasurementSheet.tsx`, `body-format.ts`, `body.css` (decisions 10, 11, 13). `body.css` keeps until
phase entreno the `.body-chart*`, `.body-data*` and `.body-card a` rules still used by the Entreno
blocks and read by trp and nav.test.tsx (none is a lock violation). Lock entries `progress/Body.tsx`,
`progress/BodyHistory.tsx`, `progress/body.css` removed (decision 14). Tests: frozen BDY-023 and BDY-024,
owned goal-sheet errors, extended width test, pinned changes 1–2; consistency, design-system,
style-helper, acc, nav.test.tsx, hoy, trp.

## Phase entreno

The Entreno blocks, `WeekSummary`, `ProgressSegments` and the page columns on app/ui (decision 12);
`training.css`, `progress.css` rewritten and `body.css` cleared of the old chart, table and
`.body-card a` rules (decision 13); `ui.css` list-row wrapping; `app/progress/{LineChart,BarChart,
ChartAxis,DataTable}.tsx` deleted; the other eight lock entries removed. Tests: pinned changes 3–8, owned
`the_progression_change_names_its_span`;
consistency, design-system, style-helper, progress-view, his, bdy, hoy, ui-catalog.

## Phase checks

`ui-charts.test.tsx` gains the frozen DSN-015 test (Body with twelve weekly measurements and
`WeeklyVolume`, boxes mocked) and DSN-016 test (every Progreso chart, Hoy's Progreso card on the basis
of finding T07 item (2), the source scan); new `progress-design.test.tsx` (DSN-027 contribution);
the consistency test confirms no T09 entry remains.

## Phase concept

`concept-03.html` and its manifest entry (decision 15) with the gates' side and bottom navigation,
theme switch and state picker. `the_overhaul_concepts_meet_the_design_gates` adds `progreso` to its
states and checks per panel one h1 «Progreso» and one segmented control; the copy of each state
(Cuerpo: «Peso», «Meta 77,0 kg», «Faltan 2,3 kg», «Partida 81,9 kg», «Tendencia», «Ver datos»,
«Cintura», «Historial», «Añadir peso», «Editar meta», «Meta 77,0 kg: faltan 2,3 kg.»; Entreno:
«Entreno», «Volumen semanal», «Esta semana frente a la anterior · fuerza», «Cardio», «Récords»,
«Progresión por ejercicio», «Racha más larga», «4 semanas»; the two sheets' title, hints, «Guardar
meta», «Quitar meta», «Cancelar»; «Meta alcanzada» and «Meta 77,0 kg alcanzada.»; «Sin meta de peso»,
«Fijar meta»; «Registra tu primer peso» without «Fijar meta»; the measurement sheet's fields; the saved
goal; «Cargando tu progreso corporal…»; «Reintentar»); the dashed goal line labelled «Meta 77,0 kg»
inside the plot within a carved well; charts as `role="img"` with a summary and «Ver datos»;
`role="dialog"` with `inputmode="decimal"`; and the deviations of decision 15 (Q1, Q2, Q3 among them).
