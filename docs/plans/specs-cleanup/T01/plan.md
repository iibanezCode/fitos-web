# Plan T01 (fitos-web): one weight formatter and reverification of the modified web cases

Cases: ACC-014, ACC-015, AIA-040, BDY-015, COM-074, COM-075, HIS-012, NAV-010, NAV-016, NAV-025, NAV-026, NAV-030, NUT-006, NUT-008, NUT-015, NUT-016, NUT-017, NUT-020, NUT-029, OFF-039, OFF-051, OFF-052, REC-022, RTN-010, SES-003, TGT-019, TRP-018, TRP-028, TRP-029. The catalog text is already corrected by the proposal; the only product change is the formatter. No new case, no new test file, no backend or contract change, no persisted data (`changes_data: false`). Manual points are validated at delivery and are not marked here.

## Audit (pinned code)

- `app/account/units.ts` exports `formatNumber` (es-ES, `maximumFractionDigits: 1`) and `formatWeight` («80 kg»). It is used by history, session, Records, WeeklyVolume, ExerciseProgression and training-format.
- `app/progress/body-format.ts` has a second `formatWeight` (es-ES, `minimumFractionDigits: 1`, «80,0 kg») used by Body (hero, summary, chart table), BodyHistory and Hoy. It also holds `formatChange`, `formatWaist`, `inputWeight`, `inputWaist` (min one decimal) which are not weight displays of the ACC-014 format and stay as they are.
- No test asserts «,0 kg» for a display weight; the validation messages «Entre 20,0 y 500,0 kg» are unrelated.

## Decisions

0. Out of scope, stated explicitly: the Cuerpo weight chart axis ticks (`Body.tsx` `LineChart format`, a unitless scale with a decimal comma) and `app/exercises/format.ts` `formatSet` (exercise detail, two decimals, always kg). They are not weight displays of the progress tiles; if they conflict with ACC-014 at delivery they are recorded as a finding, not changed here.

1. Igor's decision (not reopened): one formatter with the ACC-014 format. `app/account/units.ts` keeps it; `body-format.ts` re-exports `formatWeight` from there and drops its own, so no caller changes import.
2. `formatChange` (signed trend delta) and the input fields keep one fixed decimal: they are not part of the spec change.
3. No test is renamed or added. Existing tests of modified cases keep their names; the `bdy` test gains an assertion with a whole-number weight to cover «80 kg» in the hero and tile.

## Phase unify-formatter

Files: `app/account/units.ts`, `app/progress/body-format.ts`, `tests/acc.test.ts`, `tests/bdy.test.tsx`.

- `body-format.ts`: remove its `formatWeight`, add `export {formatWeight} from '../account/units'`.
- `cuerpo_shows_the_figures_the_charts_and_the_history` (BDY-015): make the latest measurement 80 kg (the hero reads the latest, not a history row) and assert the hero/tile reads «80 kg», not «80,0 kg».
- `weights_and_volumes_use_the_decimal_comma` (ACC-014, ACC-015) already asserts 80 → «80 kg», thousands dot from five digits and lb behaviour; it must keep passing, and one assertion that the Cuerpo formatter is the same function is added if needed.

## Phase reverify-links

No code. For each of the eight former manual cases (NUT-006, NUT-008, NUT-015, NUT-016, NUT-017, NUT-020, TRP-018, BDY-015) check the linked test exists with exactly the point name and that its body covers the expected text (e.g. NUT-015 future day without add actions, NUT-020 warning after saving, TRP-018 records, progression and volume). For the other assigned cases (including retired HIS-012, replaced by the TRP-018 segment test) check the linked test name and that it passes. Anything missing is recorded as a finding, not patched silently.

## Task contribution per case (`verification_parts`)

Manual cases are listed with their automated contribution only; it is partial where stated (NAV-010 covers folder 01 and the 04-03, 05, 08ab, 14 and 07 manifests; RTN-010 covers the detail actions, not the card overflow menu; design-gate tests check structure and copy, not visual acceptance). NUT-015: the linked test covers the read-only future day; the 422 explanation sits in an unlinked test; recorded as a non-blocking finding. Each case links the existing test named in the proposal points; manual cases (ACC-015, AIA-040, COM-075, HIS-012, NAV-010/016/025/030, NUT-029, OFF-051/052, REC-022, RTN-010, TGT-019) link the existing design-gate or behaviour test as their automated contribution (ACC-015 → the formatter test; COM-075 → `comunidad_works_at_every_width_and_theme`; NAV-030 → `the_cardio_screens_have_accepted_concepts`; NAV-025 → the two exc concept tests).

## Impact and regression

Visible change: Progreso > Cuerpo weight tile/hero, chart table, history and the Hoy weight tile read «80 kg» instead of «80,0 kg». Full web suite and typecheck must pass (lint: none configured in package.json).
