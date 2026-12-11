# T07 fitos-web: Design concepts: creation sheet in the picker, exercise library and detail

## Audit

Proposal `04-03-exercises-free-session` assigns this task NAV-025 (manual in the proposal: the concepts of the creation sheet in the picker, the library and the detail, and of the Entreno libre hero, the empty logger and the finish summary, meet the design gates and are listed in DESIGN.md `generatedConcepts`). D21 splits the concepts in two sets: this task draws the exercise set (04); task T10 draws the free-session set (03) under `docs/design/concepts/04-03/` as well. T10 will append its concepts to the same manifest; therefore the manifest of this task holds `concept-01` to `concept-03` only and T10 adds `concept-04` onwards. The proposal gives no test identity for the concept check (the two points of NAV-025 are manual with `tests: []`), so the identity is a local decision: classname `tests/exc.test.tsx` (D15) and name `the_exercise_concepts_meet_the_design_gates`.

The pinned code has the concept folders `01, 05, 08ab, 10a, 10bc, 12bc, 14`. The most recent precedent is `14` with `tests/com.test.tsx`: self-contained HTML that links `app/design/tokens.css` and `app/design/scale.css`, only semantic `var(--...)` tokens, `lang="es"`, review controls `data-select-state` and `data-theme`, one `data-state` panel per state, sheets drawn inline with `role="dialog"`. `tests/design-gates.test.ts` keeps `checkConcepts` private, so a new test file is added and that one stays untouched. Frozen contract: `exercises-api` (picker, library, create, detail, edit, delete or archive, restore); decisions D02 to D12 and D22 give the rules. No application source changes.

## Decisions (local, to confirm at acceptance)

1. **Three concepts**: `concept-01` screen `crear-ejercicio` (the picker of the routine editor with the creation sheet opened over it), `concept-02` screen `biblioteca` (`/app/entreno/ejercicios`: search, owner filter, rows, Archivados view), `concept-03` screen `ficha-ejercicio` (`/app/entreno/ejercicios/[id]`: summary, edit sheet with the rename warning, archive or delete confirmation, restore). The route paths are drawn as the concept's idea only; T09 fixes them.
2. **States**: each concept has the panels `empty`, `loading`, `error` and `saved`. Creation sheet: empty is the picker with no match and the sheet prefilled with the search text; loading is creating; error holds the field errors (`required`, `too_long`), the `duplicate_name` answer with Usar este ejercicio (naming the existing exercise, also archived) and the network failure with Reintentar keeping the values; saved is the exercise added to the routine in progress. Library: empty explains the three empty cases (no own exercises, no archived, no results); loading; error with Reintentar; saved is the populated list. Detail: empty is an exercise with no history («Sin registro», never zero); loading; error (not found, 404 and network); saved is the populated summary with the edit sheet, the rename warning, the archive or delete confirmation (consequence written out) and the archived state with Restaurar.
3. **Real copy of the contract**: the muscle groups (`back` to `other`) and equipment values are shown as Spanish labels; the duplicate message names the existing exercise; the picker offers a secondary Detalle link that opens in a new tab (D10); the rename warning says past sessions show the new name (D07); the delete confirmation says that an exercise used in routines or sessions is archived instead of deleted (D08); an archived exercise cannot be edited until restored (D09).
4. **No placeholders for missing figures**: best set and last performance show «Sin registro», never zero (D22).
5. **Shell**: lateral and bottom navigation with the gate labels; Entreno is the current item; the library is not a segment, tab or top-bar item (NAV-R06), so the concept reaches it through a link in Rutinas drawn in the library concept header (breadcrumb «Entreno / Biblioteca de ejercicios»).
6. **Test**: `tests/exc.test.tsx` holds one test, `the_exercise_concepts_meet_the_design_gates`, that reads the manifest, checks the three concepts and the gate rules (ids, screens, viewports, themes, states, copy, token links, no hex or rgb, one panel per state with distinct text, state and theme controls with jsdom, `role="dialog"` sheets) and the presence of each surface by its copy. `tests/design-gates.test.ts` is untouched; the free-session concepts of T10 will extend the manifest and the test file by their own names.
7. **Acceptance**: the manifest declares each concept PENDIENTE of product owner acceptance; `DESIGN.md` is not edited (fitos-docs).

## Impact and regression

New files only: four under `docs/design/concepts/04-03/` and `tests/exc.test.tsx`. No route, shell or stylesheet changes. Regression: SYS-003 and the existing design gate tests, which run in the full suite.

## Persisted data

Both phases declare `changes_data: false`. No migration, storage or server change.

## Phase concepts

Draw the three HTML pages following the `14` layout (tokens and scale links, sidebar and bottom navigation, state and theme controls, only semantic tokens) and register them in `manifest.json` with ids `concept-01` to `concept-03`, screens as in decision 1, viewports 390 and 1280, themes light and dark, states empty, loading, error, saved, copy `es` and deviations that each contain `DESIGN.md`, including the PENDIENTE of acceptance. Panels per decisions 2 to 5. Source paths: the manifest and three concept files under `docs/design/concepts/04-03/`.

## Phase gate-test

Create `tests/exc.test.tsx` with the test `the_exercise_concepts_meet_the_design_gates`, per decision 6. Source path: `tests/exc.test.tsx`.

## Verification parts

NAV-025: the single test above as supplementary automated evidence of this task; the two manual points stay for delivery and the free-session set belongs to T10.
