# T01 fitos-web: Professional collaboration concepts: four screens, states, 390 and 1280, light and dark

## Audit

Proposal `13a-professional-collaboration` assigns this task PRO-044 (automated: the concept manifest lists the four concepts clients list, client file with scope tabs, member invite and consent and professional invitations, viewports 390 and 1280, themes light and dark, states empty, loading, error and saved, Spanish copy, semantic tokens, no hex colors) and PRO-045 (manual: the concepts meet the gates with a calm clinical tone, reuse canvas, cards and scale, and are listed in `DESIGN.md` `generatedConcepts` with an acceptance date). The test identity is fixed: classname `tests/pro.test.tsx`, name `the_concept_files_are_complete`.

The pinned code has `docs/design/concepts/14` as the closest precedent: four self-contained HTML pages linking `app/design/tokens.css` and `app/design/scale.css`, a `manifest.json`, review controls (`data-select-state`, `data-theme`) and a single gate test (`tests/com.test.tsx`). Frozen sources: `delta_PRO.md` (PRO-R08, R09, R13, PRO-010, PRO-030 to PRO-037), `contracts/professional-api.md` and `docs/professional-tabs.md`.

## Decisions

1. Four concepts in `docs/design/concepts/13a/`: `concept-01` screen `clientes` (`/pro/clientes`), `concept-02` screen `ficha-cliente` (client file, tabs Resumen, Nutrición and Progreso for a client granted nutrition and progress, no Entreno tab), `concept-03` screen `consentimiento` (member Ajustes section: invite form with three unchecked scopes, invitations, relations with scope change, revoke confirmation and audit list), `concept-04` screen `invitaciones` (`/pro/invitaciones`).
2. Every concept has four panels `empty`, `loading`, `error`, `saved`. The client file is read-only, so `saved` is the loaded populated file and the manifest says so in a deviation; its `error` panel draws the access-not-granted and access-withdrawn states.
3. The professional concepts use the professional shell (Clientes, Invitaciones, Perfil; no member navigation) with its own labelled navigation; the member concept uses the member shell labels. Calm clinical tone, no scores, no ranking, no health values in the audit list, no chat, no export, dates dd/mm/aaaa.
4. Scope names in plain Spanish: Entreno, Nutrición, Progreso. Cap copy: limit of 20 clients reached. Invitation lasts 7 days.
5. Acceptance: the product owner pre-approved the concepts; each manifest entry records "propose 13a, aceptado por Igor el 2026-12-14". `DESIGN.md` generatedConcepts lines are added in fitos-docs.
6. Test: `tests/pro.test.tsx` holds `the_concept_files_are_complete`, reading the manifest and the four files with jsdom.

## Impact and regression

New files only: five under `docs/design/concepts/13a/` and `tests/pro.test.tsx`. No route, shell or stylesheet change. Regression: SYS-003 and the existing design gate tests in the full suite.

## Persisted data

Both phases declare `changes_data: false`. No storage, migration or server change.

## Phase concepts

Draw the four pages after the 14 layout and register them in `manifest.json` with ids `concept-01` to `concept-04`, viewports 390 and 1280, themes light and dark, states empty, loading, error, saved, copy `es`, deviations that each contain `DESIGN.md`. Source paths: manifest and the four concept files under `docs/design/concepts/13a/`.

## Phase gate-test

Create `tests/pro.test.tsx` with the test `the_concept_files_are_complete` per PRO-044, adding checks for the acceptance record and the surfaces named by PRO-R13 as supplementary evidence for PRO-045. Source path: `tests/pro.test.tsx`.

## Verification parts

PRO-044: the single test above. PRO-045: the same test as supplementary evidence, because the point is manual and the acceptance stays for delivery.
