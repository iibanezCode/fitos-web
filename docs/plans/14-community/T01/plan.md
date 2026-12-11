# T01 fitos-web: Comunidad concept: states, 390 and 1280, light and dark

## Audit

Proposal `14-community` assigns this task COM-074 (automated: the concept manifest lists the Comunidad concepts with viewports 390 and 1280, themes light and dark, states empty, loading, error and saved, Spanish copy, semantic tokens and no hex colors) and COM-075 (manual: the concepts of friend list without rank, requests, public profile preview, privacy controls, block and report sheets, the private state and the safe not-found are accepted and listed in `DESIGN.md` `generatedConcepts`). D16 makes this the first web task, and the web UI tasks wait for the acceptance date.

The pinned code has `docs/design/concepts/{01,05,08ab,10a,10bc,12bc}`, each with `manifest.json` and self-contained HTML linking `app/design/tokens.css` and `app/design/scale.css`, with the same review controls (`data-select-state`, `data-theme`), no hex colors and `lang="es"`. `tests/design-gates.test.ts` holds a non-exported `checkConcepts` helper. The proposal fixes the test identity for this task: classname `tests/com.test.tsx`, name `the_concept_files_are_complete` (D13). The top bar `Comunidad` button beside `Asistente` (D10) and the Comunidad entry deviate from `DESIGN.md` (top bar: bell only) and `member-global-surfaces.md`; each concept records it as a manifest deviation. The frozen contract is `contracts/community-api.md`; copy and states follow it and decisions D02 to D32. No source of the application changes.

## Decisions (local, to confirm at acceptance)

1. **Four concepts**: `concept-01` screen `comunidad` (`/app/comunidad`: handle, own profile, privacy controls, public view preview), `concept-02` screen `amigos` (friend list, requests, add by handle, blocked members, block and report sheets), `concept-03` screen `notificaciones` (top bar with the Comunidad button and the bell with one unread count, the page `/app/notificaciones`), `concept-04` screen `perfil-publico` (`/u/[handle]`, outside the shell).
2. **States**: every concept has four panels `empty`, `loading`, `error`, `saved`. For `perfil-publico`, `empty` is the safe not-found (the same body for unknown handle, nothing visible, blocked or flag off, D18), and `saved` is the populated visible profile; the manifest states this in a deviation entry.
3. **Handle errors** are drawn by reason in the `error` panel of `comunidad` (length, format, reserved) plus `handle_taken` and `handle_change_too_soon` with the available date, written from the reason code (the 422 body arrives as `{error:{code:'invalid_handle', reason}}`, a known non-blocking finding of the contract).
4. **Private state** is the all-private default of the own profile: the preview says nobody sees anything (as friend or public) and the public option is disabled with the flag explanation (D19). No «ranking» or counts anywhere (D05, D32).
5. **Sheets** (block, report) are drawn inline with `role="dialog"` in the populated panel, as in the 08ab concept; the block confirmation says it applies to both sides at once and does not notify (D07). The report sheet lists the five reasons and a 500-character note and a generic confirmation (D25, D27).
6. **Shell**: in-app concepts have the lateral and bottom navigation labels of the gates; the public page has none. Copy has no flame, countdown or loss pressure; dates dd/mm/aaaa.
7. **Test**: `tests/com.test.tsx` holds one test, `the_concept_files_are_complete`, that reads the manifest, checks the four concepts and the gate rules (viewports, themes, states, copy, token links, no hex, one panel per state, state and theme controls with jsdom) and the presence of the surfaces of COM-075 by their copy. `tests/design-gates.test.ts` is untouched.
8. **Acceptance**: COM-075 stays manual; the manifest declares each concept PENDIENTE of product owner acceptance and `DESIGN.md` is not edited (fitos-docs).

## Impact and regression

New files only: five under `docs/design/concepts/14/` and `tests/com.test.tsx`. No route, shell or stylesheet changes. Regression: SYS-003 and the existing design gate tests, which run in the full suite.

## Persisted data

Both phases declare `changes_data: false`. No migration, storage or server change.

## Phase concepts

Draw the four HTML pages following the 12bc layout (tokens and scale links, sidebar and bottom navigation with the gate labels, state and theme controls, only semantic tokens) and register them in `manifest.json` with ids `concept-01` to `concept-04`, screens as in decision 1, viewports 390 and 1280, themes light and dark, states empty, loading, error, saved, copy `es` and deviations that each contain `DESIGN.md`, including the PENDIENTE of acceptance. Panels: see decisions 2 to 6.

Source paths: the manifest and the four concept files under `docs/design/concepts/14/`.

## Phase gate-test

Create `tests/com.test.tsx` with the test `the_concept_files_are_complete`, per decision 7 and COM-074. COM-075 is supplemented by its copy checks. Source path: `tests/com.test.tsx`.

## Verification parts

COM-074: the single test above. COM-075: the same test as supplementary evidence, since the point is manual and acceptance stays for delivery.
