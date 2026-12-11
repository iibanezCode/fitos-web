# T12 fitos-web: Historial con cardio, Hoy y bloque de Cardio de Progreso

## Audit

Proposal `07-manual-cardio` assigns T12 thirteen cases: HIS-013 (contract point, web side), HIS-018 to HIS-022, NAV-029, TRP-028 to TRP-030, TRP-032, TRP-033 and TRP-034, under requirements HIS-R03, NAV-R06 (its T12 case is NAV-029), TRP-R06 and TRP-R07. HIS-022 and TRP-034 are manual points (three widths, themes, zoom) and stay open for delivery; their task contribution is an automated structural test. TRP-030 and HIS-013 are backend automated cases whose web part is the client side of the contract point. This is the last task of the proposal.

Pinned decisions: D13 and D25 (a missing figure is `Sin registro` or `Sin distancia`, never zero), D19 (pace calculated, never stored, read from the response), D20 (`GET /progress/volume` is strength only; no switch to duration or distance for any range; the selector lists strength only; no records or progression for cardio), D21 (history shape), D26 (one test per case, `tests/<module>.test.tsx`, name = case title in snake case), D28 (contract points: history-api `2a1b092` and progress-api `3d1b7c3`, synced by the helper at implement; `contracts/` and `contracts.lock` are not edited by hand and `tests/progress-api.test.ts` is repinned to the synced revision and sha256).

Pinned code read: `app/history/*`, `app/hoy/Hoy.tsx`, `app/progress/{api,types,WeeklyVolume,WeekSummary,WeekProgress,BarChart,DataTable,training-format,training.css,history}`, `app/app/progreso/page.tsx`, `app/exercises/format.ts` (`formatDuration`, `formatKm`, `kindLabel`, `NO_RECORD`), `app/sessions/cardio-form.ts` (`formatPace`, `cardioRoute`), tests `his.test.ts`, `history-api.test.ts`, `session-history.test.tsx`, `hoy.test.tsx`, `trp.test.tsx`, `progress-api.test.ts`, `car.test.tsx` (concept test), and the accepted concepts `docs/design/concepts/07/concept-03.html` (History row, detail, delete confirmation) and `concept-04.html` (Cardio block). Contracts read at fitos-docs: `history-api` (2a1b092) and `progress-api` (3d1b7c3).

Scope boundary: no backend, no routines, no logger or form (T09 to T11). Strength rows, strength detail, Records, progression and the volume chart do not change.

## Decisions (local, to confirm)

1. **Formatters** reuse `app/exercises/format.ts`: `formatDuration` (`32 min`, `1 h 45 min`, `1 h`), `formatKm` (`5,00 km`) and `NO_RECORD`, and `formatPace` of `cardio-form.ts` (`6:24 min/km`, from `pace_s_per_km`, never computed in the client). The concept shows `1 h 05 min` in one row; the existing formatter gives `1 h 5 min`. Consistency with the logger and the table of concept-04 (`1 h`) wins; declared cosmetic deviation.
2. **Types**: `SessionSummaryItem` and `SessionDetailData` gain optional `kind` (absent means strength, as old fixtures), `distance_km`, `pace_s_per_km`; `sets` and `volume_kg` become nullable; the detail gains `entries` (`{exercise_id, slug, name, custom, archived, duration_s, distance_km, avg_hr, notes, pace_s_per_km}`). `TodaySession` gains `kind` and `distance_km`; `progress.today` validates `kind` in `strength|cardio` and `distance_km` number or null, and the existing fixture of `progress-api.test.ts` is updated. `history.list` keeps its shape check.
3. **Cardio row** (concept-03): `h4` name, line with a `Cardio` label and the date, line with `32 min · 5,00 km · 6:24 min/km`; without distance only `45 min` (no distance, pace or zero in the row). The strength row is untouched (`N series · volume`). Grouping by week is unchanged.
4. **Cardio detail** (concept-03): header with name and date, a definition list Duración, Distancia (`Sin distancia`), Ritmo medio (`Sin registro`), then the ordered entries `1. Correr` with `duración · distancia · ritmo · N ppm` and notes, `Sin registro` for each missing part of an entry; no series, volume or exercises. Name fallback for a cardio session without name: `Sesión de cardio`.
5. **Delete confirmation**: `ConfirmDelete` takes `kind`; for cardio it says the session will no longer appear in the History and in the weekly figures (no `Última vez`, which does not exist for cardio); strength text unchanged. Same dialog, focus and retry behavior.
6. **Hoy timeline**: each item of today shows time, name, and for cardio `Cardio`, `32 min` and `5,00 km` (distance only when present); strength keeps its line. `hasHistory` logic is unchanged: a cardio session today counts as history, so the empty-state shortcut is not shown. The tile and the week figures read `sessions` and `volume_kg` from the API, which already count both kinds.
7. **Cardio block** (concept-04): a new self-contained `CardioProgress` (own `useRemote`, own error and retry, so the rest of Progreso keeps working) after `WeeklyVolume` in `progreso/page.tsx`. With `sessions === 0` it says `Aún no has registrado cardio`, a short explanation and the link `Registrar cardio` to `cardioRoute`; no chart, no table and no zero. With cardio: summary `Últimas 12 semanas: 3 sesiones, 1 h 45 min y 8,00 km` (without total distance: `Últimas 12 semanas: 1 sesión y 45 min, sin distancia registrada`), `BarChart` of the duration per week (null as bar of height zero, axis in minutes formatted with `formatDuration`), explanatory line that the strength volume does not change and cardio adds no records, and a `DataTable` Semana, Sesiones, Duración, Distancia with the weeks that have sessions newest first and `Sin registro` for a missing figure. The summary wording without distance is local copy not fixed by the contracts.
8. **Strength figures**: no source change. `progress.volume`, `progress.exercises` and the week summary read the backend, which keeps strength volume and counts both kinds in sessions and active days (D20). TRP-028 and TRP-029 are proven by tests with mocked responses shaped as the contract returns them.
9. **Manual cases**: HIS-022 and TRP-034 get structural tests (CSS reads like `the_cardio_screens_work_at_three_widths` of T11: semantic tokens, no hex or fixed widths, 44 px targets, wrapping, breakpoint) and stay for manual verification at delivery.
10. **Concept acceptance is out of scope** (plan verifier ruling): registering Igor's acceptance of the 07 concepts in `docs/design/concepts/07/manifest.json` belongs to NAV-030 (T08) and touches concepts of T08 to T11, so it is not part of T12 and will be done in a separate documentation commit.
11. **Contract repins**: the history-api pin also lives in `tests/routines-api.test.ts` (line ~32, 877ed14); after the helper syncs history-api `2a1b092` and progress-api `3d1b7c3` that test and `tests/progress-api.test.ts` are repinned to the synced revisions and sha256 read from `contracts.lock`, with no other change.
12. **Strict `kind` in today**: `progress.today` rejects an item without `kind` or with a value other than `strength|cardio`, and a `distance_km` that is neither a number nor null; `progress-api.test.ts` gets a test line for that and only its today fixture (item without `kind`) is updated. `history.list` keeps `kind` optional (absent reads as strength). Making `sets` and `volume_kg` nullable requires `setCount`, `totalVolume` and `SessionDetail` to pass `tsc`.
13. **Two `formatDuration`**: `app/history/format.ts` has its own (`m:ss`) for strength; the cardio helpers import the one of `app/exercises/format.ts` under the alias `formatCardioDuration` and never use the strength one. Declared deviations from concept-03: `1 h 5 min` instead of `1 h 05 min`, and the cardio row without distance shows only the duration (HIS-019) instead of `Sin distancia`. Further declared deviations from concept-03: (a) the detail has no session-level `Pulsaciones medias` row because the history-api detail has no session-level heart rate (it is shown per entry only); (b) the strength row stays unchanged (`HIS-018`) and does not get the `Fuerza ·` label of the concept; (c) the detail header shows the date and the time of the session as in the concept (`11 dic 2026 · 10:30`, in the profile time zone); (d) the cardio confirmation copy is aligned with the concept: `¿Eliminar esta sesión? Desaparecerá del Historial y de las cifras de la semana. No se puede deshacer.` (decision 5 is updated to this wording for cardio; the strength wording is unchanged).

## Impact and regression

History, Hoy and Progreso existing tests (`his.test.ts`, `history-api.test.ts`, `session-history.test.tsx`, `hoy.test.tsx`, `progress-view.test.tsx`, `trp.test.tsx`, `progress-api.test.ts`, `bdy.test.tsx`) stay green; fixtures without `kind` read as strength. Full vitest suite, `npx tsc --noEmit` and `npx next build` with exit code 0.

## Persisted data

All phases declare `changes_data: false`: no migration, storage or server change; nothing is written to localStorage.

## Phase history-cardio-model

`types.ts` (decision 2), `format.ts` helpers (decision 13), the repin of `tests/routines-api.test.ts` and `tests/progress-api.test.ts` (decision 11; the helper syncs both contracts at once, so both repins belong to this first phase and the later phases rely on them) (`isCardio`, cardio line, entry line, fallback name). Test `history_lists_cardio_and_strength_sessions_together` runs `history.list` against a stubbed `fetch` with the contract response, checks the cardio and strength items, and pins the synced `history-api` revision and sha256 from `contracts.lock`.

## Phase history-cardio-ui

`SessionHistory`, `SessionDetail`, `ConfirmDelete`, `history.css` (decisions 3 to 5, 9). Tests: the row, the row without distance, the detail with two entries (one with all figures, one with none), the confirmed delete and the structural widths test.

## Phase today-cardio

`progress/types.ts`, `progress/api.ts` (`today` validation), `Hoy.tsx` and `hoy.css` (decision 6). Test `hoy_lists_a_cardio_session` in `tests/nav.test.tsx` (D26 module NAV; the test mocks the profile and the progress and history clients as `hoy.test.tsx` does) and the update of the `today` fixture in `progress-api.test.ts`.

## Phase cardio-progress-block

`progress.cardio()` with validation (12 or fewer ascending weeks of `{week_start, sessions, duration_s|null, distance_km|null}` and totals), `cardio-format.ts`, `CardioProgress.tsx`, `progreso/page.tsx`, `training.css` (decision 7). Tests: `the_cardio_figures_cover_twelve_weeks` (stubbed `fetch`, pinned revision and sha256, the pin check lives in that test and the repin is done in phase history-cardio-model), the block with bars, summary and table, the empty state, and the structural widths test.

## Phase strength-figures-with-cardio

Tests only (decision 8): `progreso_does_not_switch_the_volume_for_a_mostly_cardio_range` renders `WeeklyVolume` and `ExerciseProgression` with strength-only responses next to the block and checks that no text mentions a switch and the selector lists strength only; `the_week_summary_counts_cardio_sessions` renders `WeekSummary` and `WeekProgress` (Progreso Entreno) with `sessions 2` and `volume_kg 1000`, and asserts `active_days 2` (Días activos) in `WeekSummary` only, since `WeekProgress` does not show active days.

## Verification parts

HIS-013 and TRP-030: web side of the contract points. HIS-018 to HIS-021, NAV-029, TRP-028, TRP-029, TRP-032, TRP-033: same-named tests. HIS-022 and TRP-034: manual at delivery, with an automated structural contribution each.
