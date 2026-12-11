# T08 (fitos-web): creation sheet in the exercise picker

## Audit and shared context

Audit. `app/routines/ExercisePicker.tsx` is a native `<dialog>` used by `RoutineEditor.tsx` and `SessionLogger.tsx`; both pass `onSelect(exercise)` and refocus the add button. `routines.exercises(q)` calls `GET /api/exercises?q=` and its `Exercise` type is `{id, slug, name}`. `RoutineError` keeps only `code` and `status`, so the `409 duplicate_name {existing}` body is lost. The logger autosaves through `useDraftSave` whenever `local` changes, so dispatching `addExercise` already saves the draft with the earlier sets. `contracts/` in this repo holds old copies of `routines-api` and `session-api`; `contracts.lock` has no `exercises-api`.

Decisions (frozen): D03, D04, D05, D06, D11, D10 (Detalle link), D22. Contract `exercises-api` (picker, `POST /exercises`, `409 duplicate_name {existing:{id,name,custom,archived}}`, `422 invalid_exercise {fields}`), `routines-api`, `session-api`. Concepts: `docs/design/concepts/04-03/concept-01.html` as visual reference (still pending acceptance; DESIGN.md is not edited).

Local decisions (not product scope):
- Error envelope is `{error:{code, existing}}` as the backend emits; `RoutineError` gains an optional `details`.
- Duplicate message uses the case text `Ya existe <name>` with the action `Usar este ejercicio`; if `existing.archived` the sheet shows the reserved-name message and no `Usar` action, because an archived exercise cannot be added (D09).
- `Cancelar` stays enabled while creating (as in the concept); a late result after cancel is ignored.
- The `Detalle` new-tab link of D10 points to the library detail route that arrives in T09, so it is not built here.
- Muscle group and equipment labels are the Spanish ones of the concept; `other` shows `Otro`.

Impact. Existing routine and session tests that mock `routines.exercises` keep working because new `Exercise` fields are optional in the web type. Routine items and drafts are unchanged (still `exercise_id`). No persisted data is touched, no migration.

Regression. Search stays accent-sensitive (RTN-002) because the query is passed untouched; the logger autosave/conflict tests of SES stay green.

Tests. The five new tests are added to the existing `tests/exc.test.tsx` without modifying the T07 test `the_exercise_concepts_meet_the_design_gates`, and live in `tests/exc.test.tsx`, named as the case title in snake_case, one case one test, no parametrization. Whole vitest suite, `npx tsc --noEmit` and `npx next build` must exit 0 (node_modules copied into the worktree).

## Phase contracts

Copy `exercises-api`, `routines-api`, `session-api` and `history-api` from fitos-docs at the pinned revision 877ed14 into `contracts/` and update `contracts.lock` with revision and sha256 as pinned by the proposal. The existing test `the_routines_contract_is_vendored_at_the_proposal_revision` hardcodes the old routines-api and session-api revisions and shas; update its expected values to the new pinned ones (and add exercises-api and history-api), keeping its name. Verify the sha256 equals the proposal values before writing.

## Phase api-types

`Exercise` becomes `{id, slug?: string|null, name, custom?: boolean, archived?: boolean}` (slug optional because `existing` of the 409 carries no slug). Add `routines.createExercise({name, muscle_group?, equipment?})` posting `{name, kind:'strength', ...}` to `exercises` and returning the 201 exercise. `RoutineError` keeps `details` from the error body. Own supporting test `the_exercise_client_posts_and_keeps_error_details` (not a case) checks the POST body and that a `409 duplicate_name` body is kept in `RoutineError.details.existing`.

## Phase sheet

Case EXC-003 (web side): test `a_member_creates_a_custom_exercise` renders the sheet standalone with an `onCreated` callback, fills Remo Pendlay, Espalda, Barra and asserts one POST with `{name:'Remo Pendlay', kind:'strength', muscle_group:'back', equipment:'barbell'}` and that the 201 exercise (custom true, slug null) is passed to the callback.

`ExerciseSheet` is rendered inside the picker's dialog element (child of it), prefilled name, own focus trap over `button, input, select, a[href]`. Its onKeyDown calls preventDefault and stopPropagation on Escape and also stopPropagation on Tab (the picker trap walks the whole dialog, sheet included). The native `cancel` event fires on the picker dialog, so the picker's `onCancel` and Escape handler ignore the event while the sheet is open; Escape closes only the sheet and focus returns to the picker search input. While the sheet is open the picker content outside the sheet is `inert`. Both `ExercisePicker` and `ExerciseSheet` import `./routines.css` (the logger only imports `sessions.css`, so without it the picker and sheet would render unstyled there); the sheet styles live in `routines.css`. Labels: the save button is `Crear y añadir`, the cancel `Cancelar`; where the concept copy and the case text differ the case text prevails (`Escribe un nombre`, `Ya existe Press banca`), with the concept explanation in a separate hint element. Fields: name (80 characters hint), type Fuerza fixed, muscle group and equipment selects with `Sin especificar`. Empty trimmed name shows `Escribe un nombre` and sends nothing. `409 duplicate_name` shows `Ya existe <existing.name>` and `Usar este ejercicio`, which calls the add callback with the existing exercise; an archived existing exercise shows the reserved-name message and no such action. `422 invalid_exercise` maps field codes to messages. Network or other failure keeps values and shows `Reintentar`.

## Phase picker

Rows keep the exact button `{name}` as accessible name; the `Propio`/`Catálogo` marker is a sibling `<span>` in the `<li>`, outside the button, so existing tests that find `getByRole('button',{name:'Press banca'})` keep passing (tests/routine-editor, routine-a11y, session-logger are not modified). No muscle group or equipment is shown. With a non-empty trimmed query a `Crear «<q>»` action is offered unless a result has the same name case-insensitively, and it is hidden while the results of the current query are loading; the empty state explains it. Choosing it opens the sheet over the picker prefilled with the query. Creation success calls `onSelect`.

Case EXC-022 test `the_picker_offers_the_catalog_and_the_own_exercises`: mocked fetch returns Remo con barra (custom false) and Remo Pendlay (custom true, slug null) for `exercises?q=remo`; asserts the request, both rows with markers and order, no muscle group text.

Case EXC-028 test `the_sheet_explains_duplicates_and_failures` (linked to this phase because the sheet is a child of the picker dialog): the picker is searched with `Press` (no exact match, so `Crear «Press»` is offered) and the sheet opens prefilled; the test clears the name and saves (empty, sends nothing), then types `Press banca`, which the mocked server rejects with 409; `Press banca` produces the duplicate with `Usar este ejercicio` adding the existing exercise; a new name with a rejected request shows Reintentar with typed values intact and a second try succeeds; Escape in the sheet closes only the sheet and the picker stays open.

## Phase editor-logger

Both parents already add the selected exercise through `onSelect`, and `useDraftSave` autosaves it, so production changes here are expected to be minimal (only what the two tests prove necessary); no `custom`/`archived` pass-through is added since nothing consumes it. The phase mainly carries the two integration tests.

Case EXC-027 test `a_member_creates_an_exercise_from_the_picker_without_losing_the_routine`: editor with typed name and two exercises, picker search `Remo Pendlay` with no result, Crear, Espalda, save; asserts a single POST with `muscle_group:'back'`, the exercise listed third and name plus the two earlier exercises unchanged.

Case EXC-029 test `the_same_sheet_works_in_the_session_logger`: logger with typed sets, create from the sheet; asserts the exercise is added, `sessions.save` is called with it and the earlier set values remain.

## Out of scope and owner

D10 also asks for a secondary `Detalle` link in the picker that opens the exercise detail in a new tab. The detail route is built in T09 and no case of T08 or T09 covers the link, so it is not built here; it is reported as an open question to the orchestrator (owner to decide: T09 or a later task) and not silently dropped.

## Persisted data

None: no migration or stored data change (`changes_data: false` in every phase).

## Verification parts

One automated test per case in `tests/exc.test.tsx`, as linked in the YAML.
