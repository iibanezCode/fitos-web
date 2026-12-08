# T02 fitos-web: Nutrición tab, Día view and design concepts

## Audit

Proposal `10a-nutrition-minimum` revision `a391405faf0f1569acb7faf58ad4323be5661190` assigns this task eight cases: NUT-028 (fourth shell tab), NUT-021 to NUT-024 and NUT-026 (Día), NUT-015 (future day) and NUT-029 (design concepts). It depends on web T01 (Node 24 and the stabilized tests), pinned at task commit `30496797c3d510a18e27d12082f5f8da09fe9d50` (tested `fd44904862a25dd45c99b26db3b4a779a8abeed7`). T01 is already integrated: the integration base is `6d23f0ebf69412ac499f789f5502b060b36e3086` (merge of T01), which adds `.nvmrc`, `tests/node-guard.ts` and `tests/runtime.test.ts` and touches no file this plan changes.

The pinned code has three destinations in `app/shell/destinations.ts`, consumed by `Sidebar`, `Rail` and `BottomBar` and by `tabForPath`/`titleForPath`. The CSS lays the bottom bar out with `flex: 1` items, so a fourth item needs no layout change. Segments use `SegmentedControl` with `?segmento=`; Nutrición has no segments in this propose (Recetas and Objetivo belong to 10b and 10c). Remote data is read with small `fetch('/api'+path)` clients that validate the body strictly (`app/progress/api.ts`), and timezone and units come from `useProfile`. Design gates are enforced by `tests/design-gates.test.ts` for `docs/design/concepts/01`.

The frozen contract `nutrition-api` (revision `414cfa5284dec565efcf33403298ac0bc919357d`, sha256 `97abdc11…11ff`) defines `GET /nutrition/day?date=` as `200 {date, readonly, meals: [{meal_id, name, entries: [...]}], totals}` where `totals` is `{kcal, protein, carbs, fat, fiber, fiber_partial}` or `null` with no entries, `fiber` is `null` when no entry has it, and `422` for an invalid date. Values are unrounded JSON numbers; only the web rounds. This task consumes only that route. The producer is backend T03.

## Decisions

1. **Route and URL.** Nutrición is `/app/nutricion` and opens Día, with the date in `?fecha=YYYY-MM-DD` (NUT-026). The page reads `fecha` on the server like Entreno reads `segmento`; a value that is not a real calendar date is treated as absent, so the request omits `date` and the API answers today in the member's timezone. The web never computes "today" for the request.
2. **Totals come from the API.** The web never sums entries. It renders `totals` as received and rounds only for display: kcal as a whole number, protein, carbohydrates, fat and fiber with one decimal and a Spanish comma (NUT-022).
3. **Fiber.** `fiber === null` renders no fiber row at all, never a zero. `fiber_partial === true` renders the value with a visible "parcial" mark and an accessible description (NUT-023).
4. **Precedence.** `readonly` wins over empty: a future day normally arrives with `totals: null`, and it must show "Día futuro" and no add action instead of the empty-day primary action. The empty-day action appears only when `readonly` is false.
5. **Empty day.** `totals === null` renders no summary figures, the text "Aún no hay comidas" and "Añadir alimento" as the primary action (NUT-024). Meals with no entries still render their label so the day keeps its structure.
6. **Future day.** The UI follows the API `readonly` flag: it marks the day "Día futuro" and renders no add action anywhere (NUT-015). The date strip shows the seven days ending today in the member's timezone plus the selected date when outside them, and a date input reaches older and future dates. Today is derived with `Intl` in the profile timezone only to label the strip, never to build the request.
7. **Add action target.** "Añadir alimento" and the per-meal add link point to `/app/nutricion/anadir?fecha=…&comida=…`. That route is built by web T03 in sprint S2, so until then the link has no destination. This is accepted because both tasks ship in the same proposal and the add-food screen is out of this task's scope. Raise a finding if delivery of S1 alone is ever needed.
8. **Entries are read-only here.** Rows show name, quantity, kcal, macros and the Entrada rápida badge for `source: manual_quick`. Editing, deleting and moving entries belong to T03.
9. **Loading, error and retry.** The screen follows the Progreso pattern: a status line while loading (waits for the profile), an alert with a retry button on failure, and a link to `/login` on 401.
10. **Existing tests stay.** `the_sidebar_lists_the_three_tabs_and_the_profile_opens_ajustes` and its siblings are linked by earlier proposals and keep their names. They check that Hoy, Entreno and Progreso are present, which stays true with four tabs. The new Nutrición test is added beside them and never renames them.
11. **Test identities (D13).** Web `classname` is the test file path and `name` is the title in snake case, exactly as frozen: `tests/nut-day.test.tsx` for NUT-021 to NUT-024 and NUT-026. The three manual cases (NUT-015, NUT-028, NUT-029) are manual in the product, but each task contribution needs its own automated link, so this plan adds `a_future_day_is_marked_and_offers_no_add_action`, `nutricion_is_the_fourth_tab_in_the_sidebar_rail_and_bottom_bar` and `the_nutrition_concepts_meet_the_design_gates`. Manual validation stays in delivery.
12. **Concepts and DESIGN.md.** The two concepts, Día and add food (search, quantity sheet, manual food, quick entry), are drawn in `docs/design/concepts/10a/` in fitos-web, following the layout of concepts 01: shell patterns, 390 and 1280 px, light and dark, empty, loading, error and saved states, tokens only (no hex), Spanish copy and a `manifest.json`. The `generatedConcepts` list in `DESIGN.md` lives in fitos-docs, which this task cannot edit. The entries are listed in the task record, and the DESIGN.md update goes through the docs repository before delivery; this is a follow-up, not a silent omission.
13. **Concepts first.** The Día concept is accepted before the screen is built, so `day-view` depends on `design-concepts`.

## Impact and regression

New files are the nutrition module (`app/nutrition/*`), the route, the concepts and their tests. Existing files change only in `destinations.ts` (one entry and the icon import), `shell.css` (only if the four-item rail or bottom bar overflows at 390 and 768 px) and two test files (one new test each). Hoy, Entreno, Progreso and Ajustes code is untouched. The complete web suite is the regression evidence; `tests/progress-view.test.tsx` asserts that the Progreso page text has no "nutrición", which stays true because it renders the page without the shell; pay particular attention to `tests/shell.test.tsx`, `tests/tab-memory.test.ts`, `tests/nav.test.ts` and `tests/design-gates.test.ts`. Verify exact JUnit classname and name pairs; aggregate pass counts are insufficient. The Dockerfile build and typecheck are technical checks, and the T01 Node guard requires Node 24 in the environment that runs the suite.

## Persisted data

Every phase declares `changes_data: false`. The only state is the `fecha` query parameter and the existing in-memory tab memory; no migration, browser storage or server-side change is planned.

## Phase design-concepts

Draw the Día concept (date strip, pinned summary, meals, empty and future states) and the add-food concept (search, quantity sheet, manual food, quick entry) as self-contained HTML pages in `docs/design/concepts/10a/`, register them in `manifest.json` with ids `concept-01` (screen `dia`) and `concept-02` (screen `anadir-alimento`), and add `the_nutrition_concepts_meet_the_design_gates` to `tests/design-gates.test.ts`.

Source paths: `docs/design/concepts/10a/manifest.json`, `docs/design/concepts/10a/concept-01.html`, `docs/design/concepts/10a/concept-02.html`, `tests/design-gates.test.ts`.

The new test reuses the existing gate checks by moving them into a helper parameterized by concept root and expected screens. `every_concept_meets_the_design_gates` keeps its name and its propose 01 expectations. Both concepts show the four-tab shell in the lateral and bottom navigation, the four states with distinct texts, a working theme toggle and no hex colors. The manifest deviations name DESIGN.md. Cover NUT-029.

## Phase shell-tab

Add `{ id: "nutricion", label: "Nutrición", title: "Nutrición", href: "/app/nutricion", icon: Utensils }` after Progreso in `destinations.ts`. `Sidebar`, `Rail`, `BottomBar`, `TopBar` and tab memory read the list, so the tab appears in all three modes and the title follows. Check the rail height at `MIN_RAIL_HEIGHT` and the bottom bar at 390 px, and adjust `shell.css` only if needed.

Source paths: `app/shell/destinations.ts`, `app/shell/shell.css`, `tests/shell.test.tsx`, `tests/tab-memory.test.ts`.

Add `nutricion_is_the_fourth_tab_in_the_sidebar_rail_and_bottom_bar` to `tests/shell.test.tsx`: render the shell at `/app/hoy`, assert in each of the three navs that the links are Hoy, Entreno, Progreso, Nutrición in that order and that Nutrición links to `/app/nutricion`; assert `tabForPath("/app/nutricion")` and `titleForPath("/app/nutricion")`. Add a tab-memory assertion that leaving Nutrición with `?fecha=` returns to the remembered URL. Cover NUT-028.

## Phase nutrition-client

Define the response types, a `nutrition.day(date?)` client and the formatting and date helpers.

Source paths: `app/nutrition/types.ts`, `app/nutrition/api.ts`, `app/nutrition/format.ts`, `app/nutrition/date.ts`, `tests/nutrition-api.test.ts`.

`api.ts` follows `app/progress/api.ts`: `fetch('/api/nutrition/day' + (date ? '?date=' + date : ''))` with `credentials: 'same-origin'` and `cache: 'no-store'`, a `NutritionError(code, status)`, and strict validation of the contract shape (readonly boolean, meals with `meal_id`, `name` and entries, each entry with `id`, `name`, `source`, numeric `kcal`, `protein`, `carbs`, `fat`, `fiber` number or null, and `quantity` and `unit` accepted as number and string or both null. The contract describes the quick entry only as "as above" with no food, so a `manual_quick` entry may legitimately carry null `quantity` and `unit`; the validator must not reject it, and the row then omits the quantity, totals an object or null, `fiber` number or null, `fiber_partial` boolean). An invalid shape throws `unexpected_error` rather than rendering partial data. `format.ts` holds `kcal(n)`, `macro(n)` and the fiber formatter using `Intl.NumberFormat('es-ES')` with fixed fraction digits, and a message helper like `progressMessage`. `date.ts` holds `validDate(value)`, which accepts only real `YYYY-MM-DD` dates, and the strip helpers `stripDays(todayInZone, selected)`, `shiftDay` and `todayIn(zone, now)`.

`tests/nutrition-api.test.ts` covers a valid day containing a `manual_quick` entry with null `quantity` and `unit` (accepted, badged Entrada rápida in the view), the request URL with and without a date, the 401 and network failures, shape rejection, rounding of 122.1 to 122 and 12.87 to 12,9, a missing fiber, and rejection of 2026-02-30. This supports every Día case and is not itself a case link.

## Phase day-view

Build `app/app/nutricion/page.tsx` as an async server component like `app/app/entreno/page.tsx`: `searchParams` is a Promise of `{ fecha?: string | string[] }` that is awaited, and an array value counts as absent;, and the client components `Day`, `DateStrip` and `DaySummary` with `nutrition.css` using only design tokens.

Source paths: `app/app/nutricion/page.tsx`, `app/nutrition/Day.tsx`, `app/nutrition/DateStrip.tsx`, `app/nutrition/DaySummary.tsx`, `app/nutrition/nutrition.css`, `tests/nut-day.test.tsx`.

Layout follows the accepted concept: `<h1>Nutrición</h1>`, the date strip, a pinned summary that collapses to one line on mobile, then one section per meal in API order with stacked rows (never a table) and a 44 px add link. Strip days are links to `?fecha=`, the selected day has `aria-current="date"`, and the date input navigates with `router.push`. The page waits for the profile before fetching and ignores stale responses with the generation pattern used in `WeekProgress`.

`tests/nut-day.test.tsx` mocks `../app/account/ProfileProvider`, `next/navigation` and `fetch`:

- `the_day_lists_entries_by_meal_with_computed_totals`: Desayuno and Comida appear in API order with their entries and the summary shows the API totals unchanged, and the request goes to `/api/nutrition/day` (NUT-021, contract).
- `display_rounding_is_applied_only_when_showing_values`: three entries of 33 g of Avena with unrounded values and an unrounded API total show whole kcal and one-decimal comma macros, and the displayed total is the API total rounded, not a sum of rounded rows (NUT-022).
- `fiber_is_totaled_only_from_entries_that_have_it`: total fiber 5 with `fiber_partial: true` shows "5,0 g" with the partial mark; a day with `fiber: null` has no fiber text at all and no "0" (NUT-023).
- `an_empty_day_shows_no_totals`: `totals: null` shows "Aún no hay comidas", the primary "Añadir alimento" link and no summary figures (NUT-024).
- `the_selected_date_is_addressable_by_url`: awaits the real async page entry point (`app/app/nutricion/page.tsx` called with `searchParams: Promise.resolve({fecha: '2026-12-01'})`) and `Day` with the resulting prop, so `fecha` enters through the page and not through a `next/navigation` mock; it requests `date=2026-12-01` and shows that day; rendering again with the same parameter (reload) shows it again; an invalid value such as `2026-02-30`, or an array value, omits `date` (NUT-026).
- `a_future_day_is_marked_and_offers_no_add_action`: `readonly: true` with `totals: null` (the real shape of a future day) shows "Día futuro" and no "Añadir alimento" or per-meal add link (NUT-015).

## Verification parts

- **NUT-028** (web): `tests/shell.test.tsx.nutricion_is_the_fourth_tab_in_the_sidebar_rail_and_bottom_bar`. Manual validation at 1280, 768 and 390 px stays in delivery.
- **NUT-021** (contract, web side): `tests/nut-day.test.tsx.the_day_lists_entries_by_meal_with_computed_totals`.
- **NUT-022** (web): `tests/nut-day.test.tsx.display_rounding_is_applied_only_when_showing_values`.
- **NUT-023** (web): `tests/nut-day.test.tsx.fiber_is_totaled_only_from_entries_that_have_it`.
- **NUT-024** (web): `tests/nut-day.test.tsx.an_empty_day_shows_no_totals`.
- **NUT-026** (web): `tests/nut-day.test.tsx.the_selected_date_is_addressable_by_url`.
- **NUT-015** (web, manual in the product): `tests/nut-day.test.tsx.a_future_day_is_marked_and_offers_no_add_action`.
- **NUT-029** (web, manual in the product): `tests/design-gates.test.ts.the_nutrition_concepts_meet_the_design_gates`. The DESIGN.md listing is the follow-up in decision 12.
