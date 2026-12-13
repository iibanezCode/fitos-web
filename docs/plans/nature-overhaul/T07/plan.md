# Plan T07 (fitos-web): Hoy pilot — rings, Nutrición card, weight sparkline and goal

Proposal `nature-overhaul` (frozen), base `4d81463` (develop with web T01–T06 integrated; backend
T01 with the weight goal integrated). Cases: NAV-014 (NAV-R03, modified), NAV-040 to NAV-045
(NAV-R03), NAV-049 (NAV-R04; this task adds the Hoy concept and restructures its automated test)
and DSN-025 (DSN-R10, manual; this task adds its automated contribution). Sources: DESIGN.md v3.0
(«Depth system», «Motion», «Layers, sizes and icons», «Component layer», «Buttons», «Cards»,
«Meters», «Badges, chips, and status», «Feedback», «Page structure», «Charts», «Social surfaces»
— streak badge —, «Empty, loading, and error states», «1. Today dashboard»), decisions D07, D10,
D11, D12, D19 and D22, the frozen contract `progress-api` (fitos-docs `d6e23f3`, section «Weight
goal (nature-overhaul)») and `nutrition-api` (`GET /nutrition/day`, unchanged), the accepted mockup
`assets/design-overhaul-inventario/maquetas/01-hoy-madera-charcoal.html` (01 v2: phones, desktop,
card variants and its notes) and the T04–T06 plans and notes (component rules, consistency lock,
shell).

Revision 2 (after the independent review of operation 5b0550922b3e4031): the product owner's answer
of 2026-12-13 to Q1 is decision 6a (the Progreso card's error gets its own «Reintentar»); the
timeline stays for a member without history (decision 9); the NAV-019 source check is extended over
every `app/hoy` file in a separate test this task owns, `hoy_sources_never_mention_comunidad`,
leaving the pinned one unchanged (decision 14; revision 3 moved it out of the frozen NAV-045 test); the
NAV-045 fixture is stated explicitly and the NAV-045 and DSN-R07 wording conflicts join fitos-docs
finding (b).

No persisted data or backend change (`changes_data: false` in every phase); the only contract
change is the web copy of `progress-api` catching up with the frozen revision. No Recharts, no
Stitch; charts are own SVG. The running Docker stack is not touched. No prototype was built: the
code, the tests, the mockup and the contract were read, plus small checks of `Intl` formatting in
Node.

## Audit (base 4d81463)

- **Hoy today.** `app/app/hoy/page.tsx` renders `<h1>Hoy</h1><Hoy/>`. `app/hoy/Hoy.tsx` (one dense
  client component, a T07 lock exception) loads in parallel, once the profile is ready or failed,
  `progress.week()`, `progress.today()`, `progress.training()` and `bodyApi.summary()`, then
  `hasHistory()` only when neither week nor today shows a session; a generation counter drops late
  answers and `attempt` reloads everything. It renders `header.hoy-header` (date, greeting, «N
  sesiones hoy»), `section.hoy-domains` «Resumen» with an Entreno tile (a `div.hoy-tile` holding a
  `Link.hoy-tile-link` to `/app/entreno?segmento=sesiones` with «N sesiones esta semana» and the
  volume, then `TargetReadout` and a direct `<button class="hoy-streak-badge">` «N semanas» that
  opens `StreakSheet`, a ui `Dialog`) and a Progreso tile (the whole tile is a `Link` to
  `/app/progreso` with the weight, «Cambio en 14 días: …» or «Sin tendencia todavía», «Cintura …»,
  «Sin mediciones» or «No disponible»); a week error as `div[role=alert]` with a direct
  «Actualizar resumen» button; `section.hoy-timeline` «Sesiones de hoy» with the `h2` of T06 and a
  `ul` of sessions (time, name, duration or cardio figures, «Ver sesión»), «sin sesiones hoy», the
  today error with the same button; the history error; and `section.hoy-empty` «Empieza a entrenar»
  with «Crear tu primera rutina». No Nutrición card, no ring, no sparkline, no goal.
  `hoy.css` is a T07 lock exception (`.hoy button`, `.hoy :is(a,button)`, `.hoy-streak-badge`).
- **Data available (D11).** `GET /progress/week` (`sessions`, `volume_kg`), `GET /progress/training`
  (`target.sessions_per_week`, `streak`), `GET /sessions/today`, `GET /progress/body` and
  `GET /nutrition/day` (no date: today in the member's timezone; `totals` is `null` with no entries,
  `target` and `remaining` are `null` without a target; client `nutrition.day()` in
  `app/nutrition/api.ts`, errors through `nutritionMessage`). The frozen `GET /progress/body` adds
  `goal: null | {weight_kg, start_kg, set_on, remaining_kg, progress, reached}` computed by the
  server; `remaining_kg` and `progress` are `null` only without any measurement. The web copy
  `contracts/progress-api.md` is still revision `3d1b7c3` (no goal), the web `BodySummary` type has
  no `goal`, and `bodyApi.summary` validates fields strictly but passes unknown ones through.
- **Formatting facts (checked in Node 24).** `Intl.NumberFormat('es-ES')` groups only from five
  digits: 1480 → «1480», 30589 → «30.589»; the cases need «1.480» and «2.180», so kcal on Hoy use
  `useGrouping: 'always'` (as `assistant/format.ts` already does). `formatWeight(77, 'kg')` gives
  «77 kg» (at most one decimal); the goal needs «77,0 kg». 77 kg is 169,8 lb and 2,3 kg is 5,1 lb.
- **Shared layer.** `Meter`/`Ring` mark `value > max` as `over` and paint it in `attention`; a full
  4/3 session ring would be terracotta, while mockup 01 v2 draws it sage. `Stat` renders its value
  and unit as adjacent spans with no space (its `textContent` reads «78,4kg»). There is no
  `Sparkline`, chart helper or `MacroLine` yet (T04 left Sparkline to T07; DESIGN.md names
  `MacroLine` for every place macros are listed). Every PascalCase export of `app/ui` needs a row
  in `ui-catalog.test.tsx` and a specimen in both catalog panels; variants come from `variants.ts`.
- **Consistency lock.** T07 owns `hoy/Hoy.tsx` and `hoy/hoy.css`. Outside `app/ui` the lock flags
  direct controls, any `.ui-*` selector, the control tokens and a link drawn as a button (raised or
  primary fill, raised shadow). A carved look and plain link styling are allowed. Feature CSS
  defines no custom properties; motion only under `prefers-reduced-motion: no-preference` with
  motion tokens; no hex/rgb.
- **What existing tests pin on Hoy** (names unchanged; assertions kept unless listed under
  *Pinned assertions that change*):
  - `nav.test.ts`: `hoyWith` takes the Progreso card as `heading «Progreso».closest('a')`, so the
    card link must wrap the card's heading and content; `getByText` (an element's **own** text
    nodes) of «2 sesiones esta semana», «80 kg» and «Objetivo: 3 sesiones por semana»; the streak
    badge is a button named and reading exactly «4 semanas», never inside a link, absent without a
    streak; the streak dialog «Racha semanal» and its content; «Ver sesión» links to the session;
    no history call when today has sessions; «Sin mediciones», «No disponible» once when the body
    fails; Hoy's source never mentions comunidad or community and Hoy asks no community route.
  - `hoy.test.tsx`: loading waits for the profile; the today error is an `alert` with a single
    «Actualizar resumen» button that reloads; a failed week shows «No disponible» once with an
    alert; a failed history is the **only** `alert` (`getByRole('alert')`); without a training
    summary there is no alert, no «Objetivo:» and no badge; the greeting «Buenos días, Ana» in the
    profile's time zone and the date; the empty state only without history.
  - `nav.test.tsx`: `the_date_of_hoy_reads_in_spanish` reads `.hoy-header p:first-child` as the
    date and forbids `text-transform: capitalize` in hoy.css; `hoy_lists_a_cardio_session` reads
    the «Sesiones de hoy» region's list items (name, «Cardio», «32 min», «5,00 km»);
    `each_screen_shows_its_title_once` (T06, unchanged) renders the Hoy page inside the shell with
    a pending fetch and wants one `h1` «Hoy» inside `main.shell-content` and no other heading
    named «Hoy»; `the_interactive_controls_reach_44_px` reads hoy.css rules
    `.hoy-timeline li a, .hoy-empty a, .hoy [role=alert] a` and `.hoy-tile, .hoy-tile-link` with
    `min-height: 44px`.
  - `design-gates.test.ts` `the_overhaul_concepts_meet_the_design_gates` checks every concept of
    `nature-overhaul/` against the six states of the errores concept (it has only that one).
  - `progress-api.test.ts` `the_client_calls_the_measurement_routes` and `trp.test.tsx`
    `the_cardio_figures_cover_twelve_weeks` pin the lock and SHA-256 of the web
    `contracts/progress-api.md` at `3d1b7c3`.

## Decisions

1. **Single title: «Hoy» with the greeting as subtitle (product owner, 2026-12-13).** Mockup 01 v2
   makes the greeting («Buenas tardes, Álex») the page heading; the product owner decided on
   2026-12-13 that Hoy's only `h1` stays «Hoy» and the greeting goes below it as a subtitle. The
   header becomes `header.hoy-header` inside `Hoy`: the date (first `p`, as the mockup's eyebrow
   above the title), `h1` «Hoy», the greeting `p.hoy-greeting` right after the `h1` (Fraunces, title
   size, `text-secondary`) and «N sesiones hoy» when today has sessions. The `h1` moves from
   `app/app/hoy/page.tsx` into `Hoy` so the date can sit above it; the page renders `<Hoy/>` only.
   `each_screen_shows_its_title_once` stays unchanged and keeps passing (one `h1` «Hoy» inside the
   shell's `main`, no other heading «Hoy»). The Hoy concept records this as a deviation from the
   mockup citing the product owner. `PageHeader` (DESIGN.md «Page structure») is not built here: no
   screen mounts it yet (T06 kept each screen's own `h1`) and a catalog specimen would add page
   `h1`s to `/app/design`; it is noted in the DESIGN.md finding below.
2. **Cards that navigate (DESIGN.md «Today dashboard», mockup note «La tarjeta entera es un
   enlace a su pestaña»).** Each domain card is a ui `Card` (`as="section"`, carved,
   `aria-labelledby` its `h2`) holding `div.hoy-tile` with one card link `Link.hoy-tile-link` that
   wraps the card head (`h2` + a decorative «Ver ›» in `action-text`, `aria-hidden`) and the
   card's figures, so the heading's closest link is the card link (pinned). Controls that cannot
   live inside a link (the streak badge, Añadir comida, Fijar un objetivo, the retry buttons and
   their callouts) follow the link inside `div.hoy-tile-actions`. The card link is plain (no fill,
   no shadow; text inherits `text-primary`), with the 2 px `focus-ring` at 3 px offset; on hover
   the «Ver» affordance underlines. Links: Entreno `/app/entreno?segmento=sesiones` (as today),
   Nutrición `/app/nutricion`, Progreso `/app/progreso` (pinned). The three cards sit in
   `div.hoy-cards`: one column below 1024 px, one row of three from 1024 px (DESIGN.md «same
   content at every width: three stacked cards on mobile, one row of three on desktop»).
   `section.hoy-domains` «Resumen» stays as the wrapper.
3. **Entreno card (NAV-040, NAV-R03).** Inside the card link: a `Ring` (role `meter`, name
   «Sesiones esta semana», `goal`, value `week.sessions`, max `training.target.sessions_per_week`,
   `valueText` «4 de 3 sesiones», figure «4/3») beside `strong.hoy-figure` «4 sesiones esta
   semana» (one element: the pinned `getByText`), `p` «<span>30.589 kg</span> de volumen» (the
   volume in its own span: pinned «80 kg») and `TargetReadout` («Objetivo: 3 sesiones por
   semana», with its pending change). With no session the ring is empty (no arc) and reads «0 de 3
   sesiones». Without a training summary the ring and the target are left out and the figures
   stay (pinned). While loading «Cargando…»; on a week error «No disponible» in the link and, in
   the actions, an error `Callout` (`alert`) with the progress message and a secondary `Button`
   «Actualizar resumen» (or a `ButtonLink` «Iniciar sesión» on 401). The streak badge (DESIGN.md
   «Social surfaces»: compact pill, numeric, no flame) is a secondary ui `Button` with a lucide
   `Flag` icon (`aria-hidden`) and the text «N semanas», `aria-haspopup="dialog"`, its ref given to
   `StreakSheet` as the opener; it shows only with a current streak. `StreakSheet` is unchanged.
4. **Goal meters (DESIGN.md «Meters»; mockup 01 v2).** «Over target, the fill turns attention» is
   right for limits (kcal, macros) but not for a goal the member reaches (weekly sessions, the
   weight goal): 4 of 3 sessions is the target met, drawn sage in the mockup. `Meter` and `Ring`
   take an optional `goal` flag: with it, a value at or past the maximum is `reached` (full fill
   in `action-primary`, class `ui-meter--reached` / `ui-ring--reached`) and never `over`.
   `METER_VARIANTS` becomes `["within", "over", "reached"]`; without `goal` nothing changes (the
   pinned `meters_expose_their_value_and_the_over_state` keeps the 4/3 `Meter` over). The catalog
   shows the three variants: the «Por encima del objetivo» specimens move to kcal
   («2.400 de 2.180 kcal»), and new «Objetivo alcanzado» specimens show 4/3 sessions and the goal
   «Meta alcanzada». The wording for DESIGN.md goes to the finding below.
5. **Nutrición card (NAV-041 to NAV-043, D11).** `Hoy` asks `nutrition.day()` (today in the member's
   timezone, server side) once the profile is ready or failed, with its own state and retry
   counter, so a failed day never hides the other cards and their reload never reloads the day.
   Inside the card link:
   - target and entries: `Ring` «Energía» (value `totals.kcal`, max `target.kcal`, `valueText`
     «1.480 de 2.180 kcal», figure «1.480»), `strong.hoy-figure` «700 kcal restantes» from
     `remaining.kcal` (rounded; «N kcal por encima» when negative, with the ring `over`), `p`
     «de 2.180 kcal», and three `Meter`s «Proteína», «Carbohidratos», «Grasas» with `valueText`
     «96 / 140 g» (whole grams; «… · por encima» when over, DESIGN.md «the text says so»);
   - target and no entries (`totals` null): the empty ring (value 0, «0 de 2.180 kcal», figure
     «0») and «Aún no has registrado comidas hoy»; actions: `ButtonLink` secondary «Añadir comida»
     → `/app/nutricion/anadir`;
   - no target and entries: `strong.hoy-figure` «1.480 kcal hoy» and the `MacroLine`
     «Proteína 96 g · Carbohidratos 148 g · Grasas 34 g», no ring and no meter; actions: a
     tertiary (quiet) `ButtonLink` «Fijar un objetivo» → `/app/nutricion/objetivo`;
   - neither: «Aún no has registrado comidas hoy» with Añadir comida and Fijar un objetivo;
   - loading: «Cargando…»; error: the link keeps the title, the actions hold an error `Callout`
     (`alert`) with `nutritionMessage(error)` and a secondary `Button` «Reintentar» (DESIGN.md
     «Feedback»: secondary Reintentar inside a card), or «Iniciar sesión» on 401.
   kcal and grams use `Intl.NumberFormat('es-ES', {useGrouping: 'always', maximumFractionDigits: 0})`
   in `app/hoy/format.ts`; Nutrición's own `kcal()` stays as it is (T08).
6. **Progreso card (NAV-014, NAV-044, D10).** Inside the card link: a hero `Stat` «Peso» with the
   latest weight in the member's unit (value and unit; `Stat` now separates them with a space so
   the card reads «78,4 kg»), the 14-day change in the Stat's raised change pill keeping its copy
   «Cambio en 14 días: −0,6 kg», or the caption «Sin tendencia todavía» when `delta_14d_kg` is null
   (fewer than three measurements in those days); the `Sparkline` of `trend` only when the change
   exists and there are at least two trend points, with the goal as its dashed line when there is
   a goal; with a goal and a current weight, a goal `Meter` (`goal`, label «Meta 77,0 kg»,
   `valueText` «Faltan 2,3 kg» or «Meta alcanzada», value `progress` (1 when reached), max 1) —
   the figures come from the server, converted to the member's unit with one decimal by a new
   `formatGoalWeight` in `body-format.ts`; and «Cintura 84,0 cm» only when recorded. «Sin
   mediciones» without measurements (no goal shown) and «No disponible» when the summary fails
   (decision 6a). No projection or expected-progress band.
6a. **Progreso card error with retry (product owner, 2026-12-13, answer to Q1).** When
   `GET /progress/body` fails, the card link keeps its title and «No disponible» (pinned once), and
   the card's actions hold an error `Callout` (`alert`) with `bodyMessage(error)` (never «No
   disponible») and a secondary `Button` «Reintentar» that reloads only the body summary, through
   its own retry counter and generation guard (Entreno, Nutrición, the timeline and the history
   check are not reloaded); a 401 shows a `ButtonLink` «Iniciar sesión» instead. This matches the
   Nutrición card (NAV-043) and DESIGN.md «Feedback» / «Empty, loading, and error states». Tests
   that reject the body summary and count alerts: none (`hoy.test.tsx` resolves it in every
   alert-counting case; `nav.test.tsx` `hoy_lists_a_cardio_session` and
   `the_date_of_hoy_reads_in_spanish` reject it but count no alert; `nav.test.ts`
   `hoy_without_measurements_says_so` still finds «No disponible» once and the week figures).
   New test `hoy_retries_the_progreso_card` (see *New and changed tests*).
7. **Sparkline and chart helpers (D12, DESIGN.md «Charts»: «`Sparkline`: trend only, for Hoy and
   compact rows»).** `app/ui/chart.ts` (own SVG, no library; not a component, so not exported from
   the index) holds `linearScale(domain, range)` (degenerate domain centred) and
   `smoothPath(points)` (monotone cubic Hermite, Fritsch–Carlson, the mockup's curve: no overshoot
   between points), for T09's charts too. `Sparkline({ values, goal })` draws, from at least two
   values, an `svg.ui-sparkline` (viewBox 300×48, full width, height from the aspect ratio,
   `aria-hidden`, `focusable="false"`) with the smoothed line (`action-primary`, `pathLength` 1),
   the goal as a dashed `attention` line when given (included in the scale) and the last point as an
   `attention` dot; fewer than two values render nothing. Entry motion: the line draws in
   `--duration-draw` / `--ease-out` only under `prefers-reduced-motion: no-preference`; with
   reduced motion it is drawn complete. **No value on hover, touch or keys here:** on Hoy the
   sparkline sits inside the card link, where a focusable or pointer-driven chart would be an
   interactive element inside a link and would steal the card's tap; its figures are in text (the
   weight, the change, the goal), and Progreso (T09) carries the interactive chart, its tooltip and
   «Ver datos». D12's interaction applies to the chart family of T09. Recorded as a deviation in
   the concept and in the DESIGN.md finding.
8. **MacroLine (DESIGN.md «Page structure»: one component for every place macros are listed).**
   `MacroLine({ protein, carbs, fat, fiber, digits })` renders `p.ui-macro-line` with «Proteína
   96 g · Carbohidratos 148 g · Grasas 34 g» (and «Fibra N g» when `fiber` is a number) in
   tabular figures, the separators `aria-hidden`; `digits` 0 or 1 (default 1, Nutrición's
   precision; Hoy passes 0 as the mockup shows whole grams). Labels are written out as in the
   mockup; DESIGN.md's «P · C · G · Fibra» is noted in the finding.
9. **Today's sessions (NAV-R03, mockup «Sesiones de hoy»).** `section.hoy-timeline` keeps
   `aria-label` «Sesiones de hoy» and its `h2`; the sessions are a ui `Card as="ul"` (carved list)
   of `ListRow`s: title the session name, detail `span.hoy-session-meta` with the `time`, «Cardio»
   for cardio and each figure in its own span (separated by a CSS «·»), and as action a tertiary
   `ButtonLink` «Ver sesión» (pinned). The region is always rendered, as at the base and as NAV-R03
   requires («Hoy MUST show … today's timeline»): «sin sesiones hoy» as its text when there is
   history and no session today; no row text for a member without history (its `h2` stays and the
   empty state follows it, as at the base; `hoy_shows_the_empty_state_before_any_session` only
   wants «sin sesiones hoy» absent); `role=status` «Cargando resumen…» while loading; an error
   `Callout` with «Actualizar resumen» on its error. The history error is an error `Callout` with
   the same action.
10. **Empty state (NAV-R03).** `section.hoy-empty` keeps «Empieza a entrenar» (`h2`), «Tu resumen
    aparecerá aquí cuando registres tu primera sesión» and «Crear tu primera rutina», now a
    primary `ButtonLink` to `/app/entreno?segmento=rutinas`, laid out as a carved block with the
    DESIGN.md EmptyState hierarchy; the shared `EmptyState` component is left to T14 (the task of
    empty, loading and error states), which can adopt it.
11. **No next-session card (NAV-045, D11).** Hoy asks no routine route and shows no next session or
    estimated duration. NAV-045 says «the only actions are the card links, the streak badge and the
    empty-state shortcut», but Hoy also keeps the «Ver sesión» row links (pinned by NAV-009
    `hoy_lists_today_s_completed_sessions`), Añadir comida and Fijar un objetivo (NAV-R03) and the
    card retries. Its test therefore uses the only setup where the case's sentence holds exactly: a
    member with active routines, sessions this week and a streak, **no session today**, a Nutrición
    day **with a target and entries**, a body summary that loads and no failure; there the only
    links and buttons are the three card links and the streak badge. The wording conflict goes to
    fitos-docs finding (b).
12. **Contract copy (progress-api).** `contracts/progress-api.md` becomes the frozen revision
    (`d6e23f338abd58537958ccd7894082d8f334e851`, SHA-256 `496c91eb…7b394`, the same file fitos-docs
    and the backend lock carry) and `contracts.lock` records it. `BodySummary` gains
    `goal?: WeightGoal | null` (optional so existing fixtures without the key stay valid) and the
    summary validator accepts an absent or `null` goal or a goal with numeric `weight_kg` and
    `start_kg`, a date `set_on`, `remaining_kg` and `progress` numeric or `null`, and boolean
    `reached`; anything else is `unexpected_error`. The goal routes (`PUT`/`DELETE /body/goal`) are
    T09's; no client for them here.
13. **Styles.** `hoy.css` is rewritten one declaration per line on tokens only: no direct control
    or `.ui-*` selector, no control token, no button look on a link; colours only `text-primary`,
    `text-secondary`, `text-tertiary`, `action-text` (the «Ver» affordance) and `attention-text`;
    no text on `surface-sunken`; no horizontal scroll (grid children `min-width: 0`). The pinned
    44 px rules keep their selectors (`.hoy-timeline li a, .hoy-empty a, .hoy [role=alert] a`;
    `.hoy-tile, .hoy-tile-link`), and `.hoy-tile` / `.hoy-tile-link` are the real card body and
    card link. `.streak-figures` (StreakSheet) stays. The page content stays above the floating
    bottom bar through the shell's padding (T06). The two T07 entries leave the consistency lock.
14. **Source check over every Hoy file (NAV-019).** Hoy is split into several files, while the
    pinned `nav.test.ts` `hoy_carries_no_social_card` reads only `app/hoy/Hoy.tsx` for «comunidad»
    and «community». That test stays unchanged; a separate test owned by this task,
    `hoy_sources_never_mention_comunidad` in `tests/hoy.test.tsx`, applies the same check to every
    source file of `app/hoy`, so the split does not narrow the coverage. The frozen NAV-045 test
    keeps only its own concern: no `app/hoy` source mentions the routines client.

### New and changed tests

- Frozen, new in `tests/hoy.test.tsx`: `hoy_shows_the_week_against_the_target_as_a_ring` (NAV-040),
  `hoy_shows_todays_kcal_and_macros_against_the_target` (NAV-041),
  `without_a_target_hoy_shows_the_totals` (NAV-042), `without_entries_hoy_offers_anadir_comida`
  (NAV-043), `hoy_shows_what_remains_to_the_weight_goal` (NAV-044) and
  `hoy_shows_no_next_session_card` (NAV-045), as in their verification parts.
- Frozen, changed: `tests/nav.test.ts` `hoy_shows_the_latest_weight_and_its_change` (NAV-014) and
  `tests/design-gates.test.ts` `the_overhaul_concepts_meet_the_design_gates` (NAV-049), see below.
- Task contribution, new: `tests/hoy.test.tsx` `hoy_follows_the_v3_recipes` (DSN-025).
- New, decision 6a (`tests/hoy.test.tsx`): `hoy_retries_the_progreso_card` — the summary rejects
  once: the Progreso card shows «No disponible» in its link and an error alert with «Reintentar»
  while the Entreno and Nutrición cards keep their figures; pressing it calls only
  `bodyApi.summary` again (week, today, training, history and the day are not asked again) and the
  card shows the weight; a 401 shows «Iniciar sesión».
- NAV-019 coverage (decision 14), new in `tests/hoy.test.tsx`: `hoy_sources_never_mention_comunidad`
  lists every `.ts`/`.tsx` file under `app/hoy` (`readdirSync("app", { recursive: true })` filtered
  to `hoy/`, which the T01 guard allows) and reads each through the style helper (`readSource` with
  the path built inside the call, as `consistency.test.ts` does); none mentions comunidad or
  community. The list must not be empty and must include `hoy/Hoy.tsx`.
- NAV-045 source part: `hoy_shows_no_next_session_card` reads the same files the same way and
  checks that none mentions the routines client.
- Components, new in `tests/ui.test.tsx`: `goal_meters_fill_when_the_goal_is_reached` (a `goal`
  Meter and Ring at and past the maximum are `reached`, full, never `over`; below it `within`),
  `a_sparkline_draws_the_trend_and_the_goal` (aria-hidden svg, one line through every value in
  order, the goal line inside the viewBox, the end dot on the last value, nothing below two
  values; ui.css draws only under no-preference with motion tokens), `chart_paths_are_smooth_without_overshoot`
  (`smoothPath` starts at the first point, ends at the last, keeps every control point within its
  segment's vertical range; `linearScale` maps ends and centres a flat domain),
  `the_macro_line_lists_the_macros` (text, digits, fiber only when given, separators hidden) and
  `a_stat_reads_its_value_and_unit_apart` (`textContent` «76,8 kg»).
- Component client, new in `tests/progress-api.test.ts`: `the_body_summary_reads_the_weight_goal`
  (goal parsed, `null` and absent accepted, malformed rejected; `formatGoalWeight` in kg and lb).
- `tests/ui-catalog.test.tsx` gains the `Sparkline` and `MacroLine` rows (extension); Meter and Ring
  rows already read `METER_VARIANTS`, so the new `reached` variant is checked in both panels.

### Pinned assertions that change (each forced by a frozen case)

| Test (name unchanged) | Change | Forced by |
| --- | --- | --- |
| `tests/nav.test.ts` `hoy_shows_the_latest_weight_and_its_change` | The first member's fixture gains `trend` (four points) and `trend_window_days: 7`, as the case's «measurements today and in the last 14 days» imply; `expect(tile.querySelector('svg')).toBeNull()` → the card holds an `svg.ui-sparkline` (`aria-hidden`) whose line goes through the four values, and the one-measurement member's card holds no `svg.ui-sparkline`. Every other assertion (href, «78,4 kg», «Cambio en 14 días: −0,6 kg», «Cintura 84,0 cm», «Sin tendencia todavía», no waist, no change) stays. | NAV-014 as modified («the trend as a sparkline … and the second … no sparkline»). |
| `tests/design-gates.test.ts` `the_overhaul_concepts_meet_the_design_gates` | `checkConcepts(root, screens, errores.states)` (every concept against the errores states) → each concept against its own states: `checkConcepts` accepts a per-screen map of states (an array keeps today's meaning for the other callers), the test fixes the screens (`errores`, `hoy`) and the states of each, and keeps every errores assertion; it adds the Hoy checks of the NAV-049 part. | NAV-049 («draws the states listed in its mockup» for each concept; Hoy's mockup is 01 v2). |
| `tests/progress-api.test.ts` `the_client_calls_the_measurement_routes` | Lock revision `3d1b7c3…` → `d6e23f3…` and SHA-256 `98fc09ea…` → `496c91eb…` (same three checks). | NAV-044 (Hoy reads `goal` of `GET /progress/body`, frozen `progress-api` revision `d6e23f3`). |
| `tests/trp.test.tsx` `the_cardio_figures_cover_twelve_weeks` | The same revision and SHA-256 in its lock check. | NAV-044, same reason. |

Test setup only (no assertion changes): `tests/hoy.test.tsx` and `tests/nav.test.ts` mock
`nutrition.day` in `beforeEach` with an empty day (no entries, no target), because Hoy now asks
`GET /nutrition/day` and an unanswered request would add an alert to tests that count alerts.
`tests/consistency.test.ts` deletes the two T07 entries (required: stale entries fail).

## Impact and regression

- Screens: Hoy only, plus the shared `Meter`/`Ring` (opt-in `goal`), `Stat` (a space between value
  and unit; whitespace between flex items does not render, so the layout is unchanged) and the
  catalog. `Stat` is mounted only by the catalog today. No route, API, data or backend change; the
  contract copy only catches up with the frozen revision.
- Behaviour kept: every pinned Hoy assertion listed in the audit; the risky spots are the
  `getByText` exact strings (kept as single elements), the single alert in the history-error test
  (Nutrición mocked; card errors are alerts only when they happen), the unique «No disponible»
  (neither the Nutrición nor the Progreso callout says it), the card link around the Progreso heading, the badge outside
  any link, the date as the header's first `p`, the 44 px rules, and the single `h1`.
- `TargetReadout` keeps importing `progress.css` (a T09 exception); Hoy no longer styles any control
  itself.
- The suite runs in full (`--full-suite`, last task of the sprint and shared chart pieces), plus
  `npx tsc --noEmit` and a production build (`next build`), and a `next start` smoke of `/app/hoy`
  and `/app/design`. The worktree needs `npm ci` first. New frozen tests are run against the base
  Hoy (stashing the Hoy files) to show they fail there.
- Findings to record after the plan closes and before implement (fitos-docs, not blocking):
  (a) DESIGN.md generatedConcepts needs its own line for
  `fitos-web docs/design/concepts/nature-overhaul/concept-02.html` (Hoy; 390 and 1280 px, light and
  dark; built from mockup 01 v2 accepted 2026-12-12), as T03 recorded for concept-01; (b) DESIGN.md
  should describe what T07 settles: goal meters (`reached`, never attention) in «Meters», the
  decorative Hoy sparkline inside a card link in «Charts», Hoy's single `h1` «Hoy» with the greeting
  as subtitle (product owner, 2026-12-13) and the unbuilt `PageHeader` in «Today dashboard» /
  «Page structure», and the written-out labels of `MacroLine`; plus two spec-wording conflicts:
  NAV-045's «the only actions are the card links, the streak badge and the empty-state shortcut»
  against the «Ver sesión» rows (NAV-009), Añadir comida, Fijar un objetivo and the card retries
  (decision 11), and DSN-R07 («a point MUST show its value and date on hover, on touch and with the
  arrow keys») against the decorative Hoy sparkline (decision 7), which should scope DSN-R07 to the
  ChartFrame charts and leave out the Sparkline.

## Phase progress-goal

Copy `contracts/progress-api.md` from fitos-docs at `d6e23f3` byte for byte and update its
`contracts.lock` entry (revision and SHA-256). Add `WeightGoal = {weight_kg, start_kg, set_on,
remaining_kg: number | null, progress: number | null, reached: boolean}` and `goal?: WeightGoal |
null` to `body-types.ts`; extend the summary validator in `body-api.ts` (decision 12); add
`formatGoalWeight(kg, unit)` (one fixed decimal after converting, «77,0 kg», «169,8 lb») to
`body-format.ts`. Update the two pinned lock checks and add
`the_body_summary_reads_the_weight_goal` to `progress-api.test.ts`. `bdy.test.tsx` and
`nav.test.ts` keep passing with summaries that have no `goal` key.

## Phase ui-meters-charts

`variants.ts`: `METER_VARIANTS = ["within", "over", "reached"]`. `Meter.tsx`: optional `goal` in
the shared props and in `measure()` (decision 4). `Card.tsx`: `{" "}` between the Stat value and
unit. New `chart.ts` (`linearScale`, `smoothPath`), `Sparkline.tsx` and `MacroLine.tsx`; both
components exported from `index.ts`. `ui.css` (one declaration per line, tokens only): the reached
variants (action fill, as within), `.ui-sparkline` (block, full width, auto height, visible
overflow), `.ui-sparkline-line` (no fill, `action-primary`, round caps and joins),
`.ui-sparkline-goal` (`attention`, dashed), `.ui-sparkline-end` (`attention` fill), the draw entry
(`stroke-dasharray`/`stroke-dashoffset` 1 → 0 with `@keyframes ui-sparkline-draw`, only under
`prefers-reduced-motion: no-preference`, `--duration-draw` `--ease-out`), `.ui-macro-line` and its
value and separator spans (`text-secondary`, values `text-primary` 600, tabular figures). Catalog:
Meter and Ring specimens as in decision 4, a Sparkline specimen with and without the goal (sample
values of the mockup), a MacroLine specimen with and without fiber. `ui-catalog.test.tsx` rows
`Sparkline: { states: [] }` and `MacroLine: { states: [] }`; the five component tests of *New and
changed tests* in `ui.test.tsx`.

## Phase hoy

Rewrite `app/hoy/Hoy.tsx` as a container (profile gating, the existing parallel load with the
generation guard and `attempt`, plus the separate day load and the separate body-summary reload, each
with its own retry) that renders the header
(decision 1), `section.hoy-domains` with `div.hoy-cards` and the three cards, the timeline and the
empty state; the cards and the timeline live in their own files in `app/hoy/` (`HoyCard.tsx` for
the shared card frame of decision 2, `EntrenoCard.tsx`, `NutritionCard.tsx`, `ProgressCard.tsx`,
`TodaySessions.tsx`) with `format.ts` for the grouped kcal and whole grams. Every control comes
from `app/ui` (`Button`, `ButtonLink`, `Callout`, `Card`, `ListRow`, `Ring`, `Meter`, `Stat`,
`Sparkline`, `MacroLine`) or is a plain `Link`. `app/app/hoy/page.tsx` renders `<Hoy/>`. Rewrite
`hoy.css` (decision 13). Delete the `hoy/Hoy.tsx` and `hoy/hoy.css` entries of
`tests/consistency.test.ts`. Tests: the six frozen tests, `hoy_follows_the_v3_recipes`,
`hoy_retries_the_progreso_card` and `hoy_sources_never_mention_comunidad` (decision 14) in
`hoy.test.tsx`, the NAV-014 change and the setup mocks in `nav.test.ts` and `hoy.test.tsx`. The
pinned Hoy tests of `nav.test.tsx` and `hoy.test.tsx`, `shell.test.tsx` and the lock keep passing.

## Phase concept-hoy

Add `docs/design/concepts/nature-overhaul/concept-02.html` and its manifest entry: screen `hoy`,
viewports 390 and 1280, themes light and dark, copy `es`, states `demo` (the demo member of the
mockup: 4 de 3 sesiones, 30.589 kg, streak 5 semanas, 1.480 of 2.180 kcal with 700 kcal restantes
and the three meters, 79,3 kg with −0,6 kg, the sparkline with the goal line, Meta 77,0 kg and
Faltan 2,3 kg at half, Cintura 86,5 cm, two sessions today), `empty` (a new member: empty
session ring, no target and no entries, Sin mediciones, the «Sesiones de hoy» region with its
heading and no rows, then Empieza a entrenar), `loading`, `error` (the Nutrición card's error and
the Progreso card's «No disponible» with its error and Reintentar, each card on its own, while the
Entreno card stays), then the mockup's
variants `sin-objetivo`, `sin-comidas`, `sin-meta`, `meta-alcanzada`, `sin-mediciones`,
`semana-vacia`, plus `sin-tendencia` (one measurement: «Sin tendencia todavía», NAV-014) and
`racha` (the «Racha semanal» dialog over the demo, DSN-025). Built like concept-01: links
`tokens.css` and `scale.css`, no hex (logo and icons with token classes), the shell around every
panel (sidebar with lockup from 1024 px, top bar with the mark and the four controls, floating
bottom bar), each panel a full Hoy at 390 and 1280 px with a short note, review controls
(`data-select-state`, `data-theme` light/dark), one visible panel. Every panel has one `h1` «Hoy»
followed by the greeting. Deviations (each naming DESIGN.md): the acceptance line first; the
single `h1` «Hoy» with the greeting as subtitle (product owner, 2026-12-13); no saved state (Hoy
saves nothing); the badge reads «N semanas» (08ab, pinned) instead of «Racha de N semanas»; the
change pill keeps «Cambio en 14 días: −0,6 kg» instead of «−0,6 kg en 14 días»; goal meters fill
sage at or past the goal; the Hoy sparkline is trend only without tooltip or «Ver datos» (decision
7); each session row keeps «Ver sesión».

In `tests/design-gates.test.ts`, `checkConcepts` accepts `states` as an array (unchanged meaning)
or a map from screen to states; `the_overhaul_concepts_meet_the_design_gates` keeps the acceptance
and errores checks and checks each concept against its own states, plus the Hoy checks of the
NAV-049 part: the copy per state («4 de 3 sesiones», «30.589 kg», «1.480», «700 kcal restantes»,
«96 / 140 g», «1.480 kcal hoy», «Fijar un objetivo», «Aún no has registrado comidas hoy»,
«Añadir comida», «Reintentar», «Meta 77,0 kg», «Faltan 2,3 kg», «Meta alcanzada», «Sin tendencia
todavía», «Sin mediciones», «Crear tu primera rutina», «Racha semanal»), one `h1` «Hoy» per panel
with the greeting as its next sibling, no next-session or estimated-duration text, the meters with
their values, the sparkline `aria-hidden`, the dialog in `racha`, and the product owner's
deviation.
