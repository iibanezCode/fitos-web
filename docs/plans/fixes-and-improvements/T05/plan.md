# Plan T05 (fitos-web): Concept manifest of 07 and the email link check

Cases: NAV-010 (manual), NAV-039 (automated), AUT-005 (manual). No product code, API, contract or persisted data changes (`changes_data: false`). `DESIGN.md` and everything in `fitos-docs` stay untouched: the per-file `generatedConcepts` entries need acceptance dates that Igor provides and the orchestrator adds them.

## Audit (pinned code)

- `docs/design/concepts/07/manifest.json` has six concepts. The first deviation of each reads «DESIGN.md generatedConcepts no registra este concepto: DESIGN.md generatedConcepts registra este concepto (propose 07-manual-cardio, aceptado por Igor el 2026-12-11).», which contradicts itself. The manifests of 04-03, 05, 08ab and 14 use the clean form «DESIGN.md generatedConcepts registra este concepto (propose <folder>, aceptado por Igor el <date>).» as their first entry, and each other deviation starts «DESIGN.md: …» and is a single sentence.
- `tests/car.test.tsx` (`the_cardio_screens_have_accepted_concepts`) already reads the 07 manifest: every deviation includes «DESIGN.md», and exactly one kind of marker (PENDIENTE or «aceptado por Igor el <date>») appears. It stays valid after the fix.
- `tests/nav.test.ts` has no manifest test. AUT-005 web is the manual check of the email link; the web already offers resend for an expired link (`app/auth/VerifyEmail.tsx`) and has tests `expired_verification_offers_resend` and `strict_mode_submits_a_verification_token_once` in `tests/verify.test.tsx`.

## Decisions

1. The first entry of each 07 concept becomes «DESIGN.md generatedConcepts registra este concepto (propose 07, aceptado por Igor el 2026-12-11).», the same form and the same folder label style as the other four manifests (`propose 04-03`, `propose 05`, `propose 08ab`, `propose 14`) and as DESIGN.md (`propose 07`). The other deviations are kept; they already read as one sentence each.
2. New test `the_manifest_of_the_07_concepts_is_consistent` in `tests/nav.test.ts`, one case one test, not parameterized. It reads the 07 manifest and asserts, for every concept: each deviation is a non-empty string ending in a period that contains exactly one sentence (no sentence break followed by a capital letter) and mentions «DESIGN.md» once; exactly one deviation is the registration entry and it matches the clean form with date; no entry says «no registra» or «PENDIENTE», so none contradicts another; every other entry starts «DESIGN.md: ». It reads the manifests of 04-03, 05, 08ab and 14 and asserts that their registration entry matches the same pattern, so the 07 form is compared with the reference form.
3. Verification parts follow data-model 4.7.2: a part's `mode: automated` records the task's own automated contribution even when the web point is manual (`tests: []` in the proposal); the manual validation itself stays with delivery and is not marked here. AUT-005 and NAV-010 are manual and run by the orchestrator at delivery. NAV-010 links the same new test as its automated contribution (it is the gate on the manifests that list the concept registration), AUT-005 links the two existing verify tests; no code changes for them.
4. Manual runs at delivery. AUT-005: with a used verification token and a new token received in Mailpit, the used link answers 410 `token_expired_or_used` and the web offers resend; the new link, opened once in a regular browser, sends one request, answers 200 and shows «Correo confirmado». NAV-010: the reviewer checks each concept folder against the design gates and DESIGN.md generatedConcepts per file (folder, file, screen, widths, acceptance date).
5. Scope. T05 edits only the manifest of 07 (NAV-039). DESIGN.md already lists concept-01 to concept-06 of 07 per file with 2026-12-11, so the registration entry written in the manifest is true; nothing is added for 07. Other manifests are out of scope and are reported to the orchestrator, not edited: 01 (nine concepts whose first deviation is about the four destinations, and DESIGN.md lists eight lines for its nine files), 10a and 12bc (first deviation says DESIGN.md «debe registrar», although DESIGN.md already lists them per file) and 10bc (registration entry cites a commit instead of an acceptance date). The new test reads only 07 plus the reference manifests 04-03, 05, 08ab and 14.
6. Sentence rule of the test: an entry is one sentence when it ends with a period and `/[.!?](?=\s+[A-ZÁÉÍÓÚÑ])/` does not match inside it; periods followed by «»)» (the quoted copy of concept-05) do not match because they are not followed by whitespace.

## Phase manifest-07

`docs/design/concepts/07/manifest.json` (decision 1) and `tests/nav.test.ts` (decision 2). `tests/car.test.tsx` is listed because it reads the same manifest; it is re-run and not edited unless its marker check needs it. The NAV-039 test is the one named in the proposal point. Persisted data: none.

## Impact and regression

Depends on T04 (integrated). Regression: the full web suite, typecheck and lint; `tests/car.test.tsx`, `tests/design-gates.test.ts` and `tests/verify.test.tsx` are the tests nearest the change.
