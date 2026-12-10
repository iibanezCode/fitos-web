# T01 fitos-web: Shared Spanish number formatter, progression line and accepted concept manifest

## Audit

Base fitos-web `d00b033da6b4304e3e4d8f769782ffd172f9a334`, proposal revision `535ed2876eca609e8a9e93686edee63b70b076b6`. Scope is web only: no backend, infra or contract change; numbers stay in kg with their decimals in state and API, only presentation changes. Decisions D01-D07 of `propose/web-fixes-v071/decisions.md` apply (D03 format, D04 line, D05 manifest, D07 test links).

Findings at the base:
- `app/account/units.ts` `formatWeight` is `Number(x.toFixed(1))`, which prints a decimal point and no thousands separator. It feeds `app/history/format.ts` `formatVolume` (history list, session detail, week summary `WeekSummary`/`WeekProgress`, Hoy Entreno tile), `app/progress/training-format.ts` (`formatSet`, `volumeSummary`), `Records.tsx`, `WeeklyVolume.tsx` and `ExerciseProgression.tsx` tables. Fixing it fixes all of those.
- `training-format.ts` `formatCount` is already `Intl.NumberFormat('es-ES',{maximumFractionDigits:1})` and drives chart axes in `ExerciseProgression`/`WeeklyVolume`; it duplicates the new formatter and will reuse it.
- Hand-formatted kg outside `formatWeight`: `app/sessions/SessionLogger.tsx` (end-of-session summary volume with `maximumFractionDigits:2`, the "Récords batidos" lines `${weight_kg} kg × reps` formatted the same way, and the "Última vez" sets `${weight_kg} kg`) and `app/sessions/UnsavedChanges.tsx` (`toLocaleString('es-ES')`). They move to the shared formatter in kg.
- `app/progress/body-format.ts` `formatWeight`/`formatChange` are body-measurement formatters with fixed one decimal ("78,4 kg", "80,0 kg"); they already use the comma and never print a point, body weights never reach five digits, and the weight chart (`Body.tsx`) must not change. They stay as they are. The Hoy progress tile and Body keep their existing tests. This is reported as a point for the product owner at the end of the task, not changed here.
- `WeightField` shows `Number(fromKg(value,unit).toFixed(1))` as the editable value of a numeric input; it must not go through the presentation formatter (an `input type=number` needs a dot). Untouched.
- `app/assistant/format.ts` is out of scope.
- `LineChart.tsx` draws the optional server `trend` as a `polyline` (`body-chart-trend`) and the raw points as circles; `ExerciseProgression` passes no trend so only dots show.
- `docs/design/concepts/08ab/manifest.json` has in both concepts a deviation "DESIGN.md: concepto pendiente de aceptación ...". The 05 manifest uses "DESIGN.md generatedConcepts registra este concepto (propose 05, aceptado por Igor el ...)".

## Decisions

1. `units.ts` exports one `Intl.NumberFormat('es-ES',{maximumFractionDigits:1})` helper `formatNumber(value)` and `formatWeight(kg,unit)` = `${formatNumber(fromKg(kg,unit))} ${unit}`. Default es-ES grouping gives 5837, 16.716, 29.961,3; lb keeps one decimal with comma. `formatCount` in `training-format.ts` becomes an alias of `formatNumber`.
2. SessionLogger (summary volume, Récords batidos lines, Última vez sets) and UnsavedChanges call `formatWeight(value,'kg')` (logger is kg-only); null weights keep their current dash/0 fallbacks. Declared behaviour change: the logger summary and records move from at most two decimals to at most one, as D03 says (82.25 shows as 82,3 kg). The finishing-with-records test in `tests/trp.test.tsx` (102.5 kg) is updated and extended.
3. `LineChart` gets an optional boolean prop `connect`; when true it draws a `polyline` through the raw points sorted by date (same `body-chart-trend` class and CSS as the weight line), with `points` circles still drawn. Default false, so `Body.tsx` (weight and waist charts) is byte-for-byte unchanged. `ExerciseProgression` passes `connect`. Under two points the existing explanation (TRP-019) remains.
4. The manifest deviations about pending acceptance are replaced in both concepts by "DESIGN.md generatedConcepts registra este concepto (propose 08ab, aceptado por Igor el 2026-12-10)." Other deviations are kept; every entry still contains "DESIGN.md".
5. Test names: `weights_and_volumes_use_the_decimal_comma` in `tests/acc.test.ts`, `the_progression_is_drawn_as_a_line` in `tests/trp.test.tsx`, `the_accepted_concepts_are_recorded_as_accepted` in `tests/design-gates.test.ts`; one test per case, not parametrized.

## Impact and regression

`changes_data: false` in every phase: no persisted data, storage key, migration or API payload is touched. Existing tests that assert old strings change with the formatter: `his.test.ts`, `session-history.test.tsx`, `progress-view.test.tsx` ("220.5 lb" to "220,5 lb"), `trp.test.tsx` ("10500 kg" to "10.500 kg"), and any other found by running the full suite (`nav.test.ts`, `hoy.test.tsx`, `ses.test.ts`, `session-logger.test.tsx`, `session-conflict.test.tsx` are listed as potentially affected). `bdy.test.tsx` (body formats and weight chart) must pass unchanged. Regression: full web `default` suite, `npx tsc --noEmit` and `npx next build` (exit code read from the real exit status) as technical checks.

ACC-015 is manual and is validated at deliver (its verification_parts entry only carries the automated evidence the helper requires; the case stays manual in the propose); its automated contribution here is the screen tests asserting the new strings (history, session detail, week summary, records, progression, volume, Hoy, logger summary) and ACC-014 as the linked evidence.

## Phase formatter

Write `weights_and_volumes_use_the_decimal_comma` in `tests/acc.test.ts` first (red at the base): `formatWeight` for 83.8 -> "83,8 kg", 80 -> "80 kg", 5837 -> "5837 kg", 16716 -> "16.716 kg", 29961.3 -> "29.961,3 kg"; the same kg values converted to lb keep at most one decimal with a comma (example 83.8 kg -> "184,7 lb"); no result matches `/\d\.\d{1,2}\s/` as a decimal point. Also adapt the existing `pounds_are_shown_and_kilograms_stored` assertion if needed. Then change `units.ts`, alias `formatCount`, and switch `SessionLogger.tsx` and `UnsavedChanges.tsx`. Update the tests that asserted point or unseparated strings and add screen-level assertions with decimals or five digits where cheap (records best session 10.500 kg, weekly volume table, session detail). Leave `WeightField`, `body-format.ts` and `app/assistant/*` untouched. Run the touched test files, then the full suite.

## Phase progression-line

Write `the_progression_is_drawn_as_a_line` in `tests/trp.test.tsx` first (red at the base): render `ExerciseProgression` with an exercise whose three points arrive out of date order; assert the chart svg has one `polyline` with three coordinate pairs whose x values increase, and three `circle` points; in the same test render a single-session exercise and assert the explanation text and no chart `img`. Then add `connect` to `LineChart` and pass it from `ExerciseProgression`. Run `trp.test.tsx` and `bdy.test.tsx` (weight chart unchanged) and the full suite.

## Phase accepted-manifest

Add `the_accepted_concepts_are_recorded_as_accepted` to `tests/design-gates.test.ts` first (red): read `docs/design/concepts/08ab/manifest.json`, assert both concepts have a deviation containing "propose 08ab, aceptado por Igor el 2026-12-10" and that no deviation matches /pendiente/i. Then edit the manifest. `DESIGN.md` in fitos-docs is not touched. The existing `the_cuerpo_concept_meets_the_design_gates` must keep passing.
