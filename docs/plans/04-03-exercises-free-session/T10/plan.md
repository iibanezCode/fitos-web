# T10 fitos-web: Design concepts: Entreno libre hero, empty logger and finish summary with Guardar como rutina

## Audit

Proposal `04-03-exercises-free-session` assigns this task only NAV-025 (manual in the proposal, two manual points: `concept-exercises`, covered by T07, and `concept-free-session`, this task's set; both `tests: []`). D21 splits the concepts in two sets under `docs/design/concepts/04-03/` of `fitos-web`; T07 drew `concept-01` to `concept-03` (creation sheet, library, detail) and its plan reserved `concept-04` onwards for T10. This task draws the free-session set and adds no application behavior: SES-035 to SES-041, NAV-021 to NAV-023 and RTN-025 belong to T11. The open product question of D10 (secondary Detalle link in the picker) is not touched by this task; the picker is not redrawn as a concept (it is the existing full-screen picker, with the creation sheet already in `concept-01`), it is only referenced.

Pinned code: `docs/design/concepts/04-03` (manifest and three concepts of T07, with the layout, the shell and the review controls to follow), `tests/exc.test.tsx` (one design test, `the_exercise_concepts_meet_the_design_gates`, which asserts that the manifest ids are exactly `concept-01` to `concept-03`). Current UI vocabulary read in `app/sessions/*` (DraftBanner «Sesión en curso» and «Continuar sesión», DraftSheet «Ya tienes una sesión en curso», «Continuar», «Descartar y empezar», «Cancelar», logger «Añadir ejercicio», «Terminar sesión», «Volver a guardar», summary «Sesión guardada», «Récords batidos») and `app/routines/RoutineList.tsx`. Contracts: `session-api` (free start, default name `Entreno <d> <mon>`, 1 to 80 characters `invalid_name`, `draft_exists`, `version_conflict`, `no_completed_set`) and `routines-api` (`POST /sessions/{id}/routine`, name defaults to the session's, `422 invalid_name`, not idempotent). Decisions D13, D14, D17, D18, D19, D21, D22.

## Decisions (local, to confirm at acceptance)

1. **Three concepts**: `concept-04` screen `entreno-libre` (the Entreno start hero and empty state), `concept-05` screen `logger-vacio` (the logger of a free session), `concept-06` screen `resumen-libre` (the finish summary with Guardar como rutina). The routes are not changed or invented: they are the existing `/app/entreno`, the logger and its summary.
2. **States**. Hero: empty is a member without routines and without a draft (Crear rutina and Entreno libre); loading is the start in progress; error holds the start failure with Reintentar and the draft that already exists (Continuar, Descartar y empezar with its confirmation, Cancelar); saved holds the hero with a routine (Empezar primary, Entreno libre secondary) and the hero with a draft (Sesión en curso, Continuar sesión, no Entreno libre). Logger: empty is the free session just started (editable name «Entreno 11 dic», «Añade tu primer ejercicio», Añadir ejercicio, Terminar sesión disabled); loading is the draft opening or saving; error holds not saved with Volver a guardar, the version conflict, the invalid name (1 to 80 characters) and the finish refused without a completed set; saved is the logger with Press banca and one set row, the repeated exercise flag and the discard confirmation that says the draft will be lost. Summary: empty is the summary of a free session without records, with Guardar como rutina and the name filled in; loading is saving the routine; error keeps the summary and offers Reintentar (and the invalid name case); saved shows «Rutina guardada» with the link to the routine and no second save, next to the summary of a session from a routine that has no such action (D18).
3. **No placeholders for missing figures**: a figure without data is «Sin registro», never zero (D22).
4. **Shell**: lateral and bottom navigation with the gate labels, Entreno current; the logger concept hides the bottom bar as SES-041 requires (the concept shows the logger with the bottom navigation hidden and the sidebar only on desktop, still carrying the labelled navigation landmarks for the gate). Drafting detail resolved in the page: the logger concept keeps both `nav` landmarks in the DOM and hides the bottom one with a class, so the shared gate checks hold.
5. **Test**: `tests/exc.test.tsx` gets the test `the_free_session_concepts_meet_the_design_gates`. The gate rules of T07 become a shared helper of the file used by both design tests; the first keeps its name and its assertions on `concept-01` to `concept-03` (the exact-ids assertion is restricted to the exercise screens) and the new one checks `concept-04` to `concept-06` and the copy of each surface.
6. **Acceptance**: the manifest declares each concept PENDIENTE of product owner acceptance; `DESIGN.md` is not edited (fitos-docs).

## Impact and regression

New files: three concept pages. Edited: `manifest.json` (appended entries) and `tests/exc.test.tsx`. No route, shell or stylesheet change. Regression: SYS-003 and the existing design gate tests, in the full suite.

## Persisted data

Both phases declare `changes_data: false`. No migration, storage or server change.

## Phase concepts

Draw the three pages following the layout of `concept-01` of the set (tokens and scale links, shell, review controls `data-select-state` and `data-theme`, one `data-state` panel per state, only semantic tokens, dialogs drawn inline with `role="dialog"` and an `aria-label`) and append them to `manifest.json` as `concept-04` to `concept-06` with viewports 390 and 1280, themes light and dark, states empty, loading, error, saved, copy `es` and deviations that each contain `DESIGN.md`, including the PENDIENTE of acceptance. Panels per decision 2. Source paths: the manifest and the three pages.

## Phase gate-test

Edit `tests/exc.test.tsx` per decision 5. Source path: `tests/exc.test.tsx`.

## Verification parts

NAV-025: the single new test as supplementary automated evidence of this task; the two manual points stay for delivery.
