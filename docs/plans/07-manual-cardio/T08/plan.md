# T08 fitos-web: Design concepts for the cardio screens

## Audit

Proposal `07-manual-cardio` assigns this task only NAV-030 (manual, three manual points `concept-logger`, `concept-history-progress` and `concept-routines-entry`, all with `tests: []`). D24 asks for one concept task before the UI tasks, under `docs/design/concepts/07/` of `fitos-web`, with `manifest.json`, three sets at 390 and 1280 px in light and dark with empty, running, paused, saved, error and conflict states where they apply. The task adds no application behavior: CAR-R07, CAR-R08, EXC, RTN, HIS, TRP and NAV-R06 cases belong to T09 to T12. D24 and N-05: the concepts are PENDIENTE of Igor's acceptance; the manifest must not claim acceptance and `DESIGN.md` is not edited here.

Pinned code: `docs/design/concepts/04-03` and `14` (manifest shape, layout, shell, review controls `data-select-state` and `data-theme`, one `data-state` panel per state), `tests/exc.test.tsx` (the `checkConcepts` gate helper to follow) and `app/design/{tokens,scale}.css`. Spanish copy is taken from the delta cases (CAR-032 to CAR-045, HIS, TRP, RTN, NAV-026 to NAV-028) and the contracts `session-api`, `routines-api`, `exercises-api`, `history-api`, `progress-api` (error codes and shapes). Decisions D03, D05, D06, D07, D09, D12, D13, D16 to D19, D21, D22, D24, D25.

## Decisions (local, to confirm at acceptance)

1. **Six concepts in three sets** matching the three manual points. Set 1: `concept-01` screen `logger-cardio` (states `empty`, `running`, `paused`, `saved`, `error`, `conflict`) and `concept-02` `formulario-cardio` (`empty`, `loading`, `error`, `saved`). Set 2: `concept-03` `historial-cardio` (row and detail) and `concept-04` `progreso-cardio` (the Cardio block), states `empty`, `loading`, `error`, `saved`. Set 3: `concept-05` `rutina-cardio` (kind choice, cardio editor, cardio picker) and `concept-06` `entrada-cardio` (Registrar cardio in the hero and the empty state, draft in progress), states `empty`, `loading`, `error`, `saved`.
2. **States per concept**. Logger: empty is the choice Cronómetro or Manual with the cardio picker before any draft exists; running shows 00:00:00 counting with Pausar, Siguiente entrada and the target line; paused shows «En pausa» and Reanudar; saved holds «Guardado», the finish review with the adjustable duration, the summary «Cardio guardado» with the pace and the discard confirmation drawn inline with `role="dialog"`; error holds «No se ha podido guardar» with Reintentar and the finish refused without a duration; conflict holds the read-only unsaved input and the action to load the latest version with Terminar disabled. Form: empty with the fields and numeric keypads, loading while saving, error with the exact messages of CAR-045 beside each field, saved with the summary. History: the cardio row beside a strength row grouped by week and the detail with two entries; empty is a cardio row without distance («Sin distancia»); the delete confirmation is a dialog. Progreso: bars, text summary and table; empty is «Aún no has registrado cardio» with Registrar cardio and no chart; the missing distance reads «Sin registro». Routine: Fuerza and Cardio chosen first, Duración objetivo (min) and Distancia objetivo (km) per item, the missing target message, the cardio picker and the routine row with its kind. Entry: hero with a routine (Empezar, Entreno libre, Registrar cardio), the empty state, the existing draft sheet (Continuar, Descartar y empezar with confirmation, Cancelar) and the hero with «Sesión de cardio en curso» and only Continuar sesión.
3. **Never zero**: a missing figure is «Sin registro» or «Sin distancia», never 0 (D25). Distance in km with a decimal comma (D09). Pace as «5:48 min/km».
4. **Shell**: lateral and bottom navigation with the gate labels and Entreno or Progreso current as per screen. The logger hides the bottom bar visually with a class but keeps both landmarks in the DOM, as in `04-03/concept-05`.
5. **Dialogs and sheets** are drawn inline with `role="dialog"` and an `aria-label` inside a state panel. Only semantic tokens, no hex or functional colors in the CSS.
6. **Test**: a new `tests/car.test.tsx` with one test named after the case title, `the_cardio_screens_have_accepted_concepts` (D26), applying the gates of `exc.test.tsx` to the six entries with the states of each manifest entry and the key copy of each surface. The name follows D26. The test is agnostic to the acceptance state: each entry must carry exactly one acceptance marker in its deviations, either «PENDIENTE de aceptación de Igor» (the state this task leaves) or «aceptado por Igor el <fecha>», and never both, so recording the acceptance in the manifest later (N-05, fitos-docs) does not break it and nobody has to flip an assertion.
7. **Acceptance**: each manifest entry carries deviations that mention `DESIGN.md` and declare the concept PENDIENTE de aceptación de Igor; `DESIGN.md` is not edited (fitos-docs).
8. Contract copy not fixed by the contracts (routine target messages, kind labels) is invented here as drafting copy and flagged in the deviations for review.

## Impact and regression

New files: six concept pages, `manifest.json` and `tests/car.test.tsx`. No route, shell or stylesheet change. Regression: SYS-003 and the existing design gate tests in the full suite.

## Persisted data

Both phases declare `changes_data: false`. No migration, storage or server change.

## Phase concepts

Draw the six pages following the layout of `04-03/concept-05` (tokens and scale links, shell, review controls, one `data-state` panel per state) and write `manifest.json` with viewports 390 and 1280, themes light and dark, the states of decision 2, copy `es` and PENDIENTE deviations. Source paths: the manifest and the six pages.

## Phase gate-test

Create `tests/car.test.tsx` per decision 6. Source path: `tests/car.test.tsx`.

## Verification parts

NAV-030: the single new test as supplementary automated evidence of this task; the three manual points stay for delivery.
