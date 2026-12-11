# T09 (fitos-web): exercise library, detail, edit and delete or archive

## Audit and shared context

Audit. `app/routines/ExerciseSheet.tsx` (T08) is a creation-only dialog; `ExercisePicker.tsx` hosts it. `app/routines/api.ts` has `call`, `RoutineError` with `details`, and `routines.exercises`/`createExercise`. `Exercise` is `{id, slug?, name, custom?, archived?}`; `RoutineItem` has no `archived`. `RoutineList.tsx` (Rutinas segment of `/app/entreno?segmento=rutinas`) has no library link. `Shell` and `destinations` map every `/app/entreno/*` path to the Entreno tab, so new routes under `/app/entreno/ejercicios` keep Entreno marked with no shell change; the segments live only in `app/app/entreno/page.tsx`. `RoutineDeleteDialog.tsx` is the pattern for confirmations (native alertdialog, focus trap, focus restore). Concepts `docs/design/concepts/04-03/concept-02.html` (library) and `concept-03.html` (detail) are visual and copy references; they are pending acceptance and DESIGN.md is not edited. Their link targets define the routes `/app/entreno/ejercicios` and `/app/entreno/ejercicios/[id]`.

Decisions (frozen): D03, D04, D07 (rename warning), D08 and D09 (archive, restore, reserved name), D10 (library entry points), D17-D22 (D22: missing figures are «Sin registro», never zero; destructive actions state the consequence). Contract `exercises-api` (vendored by T08, pinned 877ed14): `GET /exercises/library?q=&source=&archived=` -> `{items:[exercise]}`; `GET /exercises/{id}` -> detail with `used`, `routines`, `summary {sessions, sets, last {performed_at, sets}, best {weight_kg, reps, date, session_id}}`; `PUT /exercises/{id}` -> exercise (409 `duplicate_name`, `exercise_archived`, `catalog_exercise`; 422 `invalid_exercise`); `DELETE /exercises/{id}` -> `{outcome: deleted|archived, exercise}`; `POST /exercises/{id}/restore`. `routines-api` (items carry `custom` and `archived`).

Stale vendored contracts. `contracts/` still holds the old copies of `routines-api`, `session-api` and `history-api`. The helper only synchronizes contracts with points of the task and T09 has no contract points (its cases are web-only), so they are not re-vendored here; `exercises-api` is already current. The code reads `archived` of routine items as optional, which the pinned `routines-api` defines but the old vendored copy does not mention. `session-api` and `history-api` stay stale until T11 consumes them.

Local decisions (not product scope):
- Routes `/app/entreno/ejercicios` and `/app/entreno/ejercicios/[id]`, as drawn in the concepts. Not a segment, tab or top-bar item (D10, NAV-R06).
- Source filter labels are «Todos», «Mis ejercicios» and «Archivados» (the case text says Mis ejercicios; the concept says Míos; the case prevails, as in T08).
- Empty Mis ejercicios shows «Aún no tienes ejercicios propios» with the action `Crear ejercicio` (the case text) that opens the creation sheet; the concept's «Ir a Rutinas» link is not used. Search without result shows «Sin resultados» and `Crear «<q>»` in the non archived views.
- The creation sheet gets an optional `submitLabel` (default `Crear y añadir`; the library uses `Crear ejercicio`); after creating in the library the member goes to the new detail.
- Zero figures of the detail (sessions, sets, routines) render «Sin registro»; D22 and EXC-032 say a missing figure is never zero.
- An archived exercise shows `Archivado` and `Restaurar` and no Editar or Eliminar; a catalog exercise has neither action (409 `catalog_exercise`).
- The rename warning of the edit sheet is always visible in edit mode, not only after changing the name.
- After `DELETE` with outcome `deleted` the app goes to the library; with `archived` the detail shows the archived exercise in place.
- The picker also filters out any result marked `archived` (defense in depth; the API already leaves them out).
- Dates: `dd/mm/aaaa` from the local date string (`best.date`) or `toLocaleDateString('es-ES')` for timestamps; weights `es-ES` (`62,5 kg`).
- The D10 secondary `Detalle` link in the picker is NOT built: no T09 case asks for it (question stays open for the product owner).

Impact. `ExerciseSheet` is shared with the picker; the create path and its T08 tests stay untouched (edit mode is additive). `RoutineItem` gains optional fields only. No persisted data, no migration.

Regression. RTN-002 (search accent-sensitive: the library passes `q` untouched), EXC-003 and EXC-028 (sheet create path); routine editor and picker tests keep passing.

Tests. New tests go in `tests/exc.test.tsx` (NAV-024 in the new `tests/nav.test.tsx`, next to `nav.test.ts`), named as the case title in snake_case, one case one test, no parametrization. The T07 and T08 tests are not modified. Whole vitest suite, `npx tsc --noEmit` and `npx next build` must exit 0 (node_modules copied into the worktree).

## Phase api-types

`ExerciseDetail = Exercise & {kind, muscle_group, equipment, last_performed_at, used, routines, summary}`; `LibraryExercise` with the same optional fields; `RoutineItem` gains `custom?`, `archived?`. Client: `routines.library({q, source, archived})`, `routines.exerciseDetail(id)`, `routines.updateExercise(id, input)`, `routines.deleteExercise(id)`, `routines.restoreExercise(id)`. Own supporting test `the_exercise_library_client_calls_the_exercise_routes` (not a case) checks URLs, methods and bodies and that error `details` are kept.

## Phase library

`ExerciseLibrary` (client): heading `Biblioteca de ejercicios`, breadcrumb link to Entreno, search box (200 ms debounce, query untouched), buttons Todos, Mis ejercicios, Archivados with `aria-pressed`, list rows linking to the detail with the name, `Propio` or `Catálogo`, muscle group and equipment of own exercises, `Última vez dd/mm/aaaa` or `Sin registro`. Archivados lists with `archived=true` and each row has `Restaurar` (POST restore, row leaves, status «<name> restaurado»; failure with Reintentar keeps it). Loading, error with `Reintentar` and the empty cases of EXC-031. `ExerciseSheet` gets only the additive optional `submitLabel` in this phase (edit mode comes in `manage`). In the library, `onCreated` navigates to the new detail and `onUseExisting` (duplicate of a non archived exercise) navigates to the detail of the existing exercise; an archived duplicate already shows the reserved-name message with no action. Pages: `app/app/entreno/ejercicios/page.tsx`. Styles in `app/exercises/exercises.css` with tokens only.

Case EXC-031 test `the_library_explains_the_empty_cases`: mocked fetch returns `{items:[]}` for `source=mine`; asserts «Aún no tienes ejercicios propios» and `Crear ejercicio`; typing `zzz` asserts the no-result text and `Crear «zzz»`.

## Phase rutinas-link

`RoutineList` header gets the link `Biblioteca de ejercicios` to `/app/entreno/ejercicios` in every state (loading, error, empty, list). Case EXC-030 test `the_library_is_reached_from_rutinas_and_filters_by_owner`: renders Rutinas, follows the link href, renders the library with Remo con barra, Remo Pendlay, Hip thrust a una pierna, Press landmine (archived) mocked; asserts `Propio` labels, `remo` search (request `q=remo`), Mis ejercicios (`source=mine`, the two own ones), Archivados (`archived=true`, only Press landmine with Restaurar).

Case NAV-024 test `rutinas_links_to_the_library_and_it_is_not_a_destination` in `tests/nav.test.tsx`: Rutinas link href; `tabForPath('/app/entreno/ejercicios')` is Entreno; `destinations` has the four tabs and the shell at that path keeps four bottom-bar links with Entreno current; the library page renders no segmented control and `SegmentedControl` still has only Rutinas and Sesiones.

## Phase detail

`ExerciseDetail` (client): loads `GET /exercises/{id}`; heading with name and the Propio, Catálogo or Archivado label; `muscle · equipment · Fuerza`; figures Rutinas que lo usan, Sesiones, Series completadas, Última vez; `Última sesión` sets (`40 kg × 10 · 40 kg × 9`) and `Mejor serie` (`62,5 kg × 5 · fecha`, link `Ver sesión` to `/app/entreno/sesiones/<session_id>`). Zeros and nulls render «Sin registro», with the note that unfinished sessions do not count. Loading, error with Reintentar, and «Ejercicio no encontrado» (404) with a link to the library. Route `app/app/entreno/ejercicios/[id]/page.tsx`.

Case EXC-032 test `the_detail_page_shows_the_summary_and_the_last_mark`: detail A (2 sessions, 4 sets, best 62.5 x 5) shows `2`, `4`, `62,5 kg × 5`, last sets; detail B (`summary {0,0,null,null}`, `routines 0`) shows «Sin registro» for every figure and no standalone `0`.

## Phase manage

`ExerciseSheet` gains edit mode (`exercise` prop plus `onSaved`): title `Editar ejercicio`, prefilled values, fixed type, the rename warning «Si cambias el nombre, se verá el nuevo en tus rutinas, en el historial y en las sesiones pasadas…», `Guardar cambios`; calls `PUT`; `duplicate_name` shows «Ya tienes «X» en tu biblioteca. Elige otro nombre.» with no `Usar este ejercicio`; `exercise_archived` and `catalog_exercise` messages; failure with Reintentar keeps values. Create mode is unchanged. `ExerciseDeleteDialog` (alertdialog, focus trap and restore like `RoutineDeleteDialog`): used -> «no se borra: se archiva… seguirá en tus rutinas y sesiones… podrás restaurarlo» with `Archivar ejercicio`; unused -> «se elimina para siempre…» with `Eliminar para siempre`; `DELETE` only on confirm, failure with Reintentar. The detail wires Editar, Eliminar and Restaurar (merging the `PUT` result into the shown detail, keeping the summary).

Case EXC-033 test `renaming_warns_that_past_sessions_show_the_new_name`: detail of a used exercise, open Editar, the warning is visible before saving, change name, save (one `PUT` with `kind:'strength'`), the detail heading shows the new name.

Case EXC-034 test `deleting_asks_for_confirmation_and_states_the_consequence`: used exercise: Eliminar shows the archive text, no `DELETE` yet, Cancelar leaves it; confirm sends one `DELETE`, the detail shows `Archivado` and `Restaurar`. Unused exercise: delete text; confirm leads to the library route (router push mocked).

## Phase editor-archived

`RoutineEditor` shows `Archivado` next to a routine item whose exercise is archived (steps list and review) and keeps it in the payload (already sent by `exercise_id`). `ExercisePicker` drops results flagged `archived`. Case EXC-035 test `the_routine_editor_keeps_an_archived_exercise`: routine with a catalog and an archived exercise; the label appears; reorder and save; the `PUT` body lists both ids in the new order; the picker, whose mocked answer includes the archived exercise, does not offer it.

## Phase layout

Responsive CSS of the exercise screens (single column at 390 px, two-column figures and wider rows from 768 px, content width at 1280 px, sheet scroll limit `max-height` with `overflow:auto` and bottom safe area so it fits with the keyboard, tokens only, no hex colors). Supporting test `the_exercise_screens_declare_the_three_width_layout` reads the stylesheets. EXC-036 is manual and stays open for delivery (widths and themes in the browser); this phase only gives the task its own automated evidence.

## Persisted data

None. `changes_data: false` in every phase; no migration or stored data.

## Verification parts

One automated test per case as linked in the YAML; EXC-036 has the supplementary automated test above and its manual point is not closed by this task.
