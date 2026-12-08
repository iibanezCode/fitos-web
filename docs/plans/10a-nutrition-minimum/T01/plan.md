# Plan T01 · fitos-web · Stabilize the intermittent web tests and pin Node 24

Proposal `10a-nutrition-minimum`, revision `a391405`, base `6bf52e6`. Assigned
case: SYS-005 (delta of SYS-R04). Decisions D10, D11 and D13 of `decisions.md`
apply. No contract is consumed or produced: `nutrition-api` is not used here.
Scope is test reliability and the Node pin; no product behavior changes, except
the focus-return fix in `draft-focus` and a possible defect fix in
`SessionLogger.tsx` if `logger-retry` finds one.

The frozen `propose.yaml` (case verification `web-automated` of SYS-005) links
`tests/runtime.test.ts` / `the_web_suite_is_stable_on_the_required_node_version`;
D13 requires creating exactly that test, so the node-guard phase uses those names
and adds one extra guard test beside it. The other three links are task evidence
beyond the proposal's single link.

## Audit of the repository

- `package.json:5-7` already declares `engines.node >=24`; `Dockerfile` (both
  stages) and `.github/workflows/ci.yml:17` use Node 24. There is no `.nvmrc`
  and nothing in the suite checks the running Node. The v0.1.0 attempts
  `ddcb6315b72a46fc` and `1903316ac1b14c4d` ran on Node 22.23.5 (EBADENGINE).
- `tests/draft-start.test.tsx:27` (`the_sheet_traps_focus_and_cancels_without_mutating_the_draft`)
  focuses the Empezar button, clicks it and, after Escape, expects focus back on it.
- `tests/session-logger.test.tsx` test `loading empty error retry and failed
  autosave retain input with unload guard` has spaces in its title, so its JUnit
  name does not follow the snake_case convention of D13.
- `app/sessions/DraftSheet.tsx:9-14` captures `document.activeElement` when it
  mounts and focuses it again on unmount. `app/sessions/StartRoutine.tsx` sets
  `busy` before awaiting `sessions.draft()`, and the trigger has `disabled={busy}`.
- Not changed: `vitest.config.ts`, the declared default suite in `product.yaml`
  (D11), `Dockerfile`, CI.

### Reproduction done while planning

Node v24.23.0, copy of the base in the scratchpad, `npm ci`. In isolation the two
test files passed 10 of 10 runs; the full suite (41 files, 156 tests) passed 6 of
6 runs and then 10 of 10 under moderate load. With the machine saturated by
CPU-burning processes (2 x cores), one of four full runs failed:
`draft-start.test.tsx > the_sheet_traps_focus_and_cancels_without_mutating_the_draft`
with `expected <body> to be <button>` at the focus assertion after Escape. So the
failure is not specific to Node 22: it is a timing race that Node 24 also shows
under load. The logger test did not fail in 10 loaded runs; its cause is not
confirmed (see `logger-retry`).

## Decisions of this plan

1. **Fix the cause, not the symptom.** No `retry` in Vitest and no longer
   timeouts to hide `draft-start`; a retried flaky test would still pass the
   guard of SYS-005 while remaining flaky.
2. **Test names.** Per D13 every link is a top-level `test()` with the title in
   snake_case. The logger test is renamed from the spaced title of D10 to its
   snake_case form (same body, same intent); this is the only rename.
3. **The guard is a pure function plus a real check.** `tests/node-guard.ts`
   exports `nodeMajorSatisfies(required, running)` (parses the lower bound of
   `>=N`); one test applies it to `process.versions.node` and `package.json`
   engines (this one fails on Node 22 by design, D11), and one applies it to
   fixed versions (`22.23.5` rejected, `24.0.0` and `25.1.0` accepted) so the
   "fails below the required major" behavior is verified on any Node.
4. **No `engine-strict`.** It would make `npm ci` fail before the suite writes its
   JUnit report, so SYS-005's guard test would never be reported.
5. **Typecheck.** `tsconfig.json` already includes `tests/**/*.ts(x)`, so the new
   guard files are type-checked by `npm run typecheck` (SYS-003/SYS-004).

## Phase node-guard

Goal: pin Node 24 and fail the suite when the running Node is older.

- Add `.nvmrc` containing `24`. Keep `engines.node` as `>=24`; the README already says Node.js 24,
  so it only gains a mention of `.nvmrc`.
- Add `tests/node-guard.ts` and `tests/runtime.test.ts` with
  `the_web_suite_is_stable_on_the_required_node_version` and
  `the_guard_rejects_a_node_major_below_the_required_one`. The first also asserts
  `.nvmrc` major equals the engines major, so the two cannot drift.
- Contribution to SYS-005: the "guard test fails when the Node major is below the
  required one" clause.
- Verify: suite green on Node 24; run the file under a Node below 24 if one is
  available (`npx -p node@22 ...`) and confirm only the first test fails.

## Phase draft-focus

Goal: focus returns to the Empezar button after the sheet closes, regardless of
timing.

- Two hypotheses, not yet distinguished (the recorded failure,
  `expected <body> to be <button>`, does not say which assertion failed):
  (H1) focus is lost to `body` when the button is disabled (`busy`) and the sheet
  remembers `body` as the element to restore; with React batching the sheet may
  mount with the button already enabled, so H1 is plausible mainly in real
  browsers. (H2) a passive-effect race: the dialog is found by `findByRole`
  before `DraftSheet`'s effect has run `first.current.focus()` / captured
  `previous`, so under load the initial focus or the restore target is `body`.
- Step 1, before any fix: run the whole file (including
  `empezar_starts_a_draft_or_asks_and_the_entry_continues_it`, which also asserts
  focus returns to the trigger after Cancelar) 30+ times under saturated CPU and record
  which assertion fails (first focus, shift-Tab wrap, or after Escape).
- Step 2, implement what the evidence supports. Common to both: `StartRoutine`
  keeps a ref to its button and passes it to `DraftSheet` as the element to
  restore (so the target no longer depends on `document.activeElement` at mount),
  and the focus restore happens after `busy` is false. For H2 additionally move
  the initial focus into a layout effect / `autoFocus` so it is set when the
  dialog is committed, and have the test await focus with `waitFor` instead of
  assuming it right after `findByRole`.
- Step 3, tests: add the deterministic
  `the_sheet_returns_focus_to_the_trigger_that_was_disabled_while_starting`
  (`sessions.draft` returns a manually resolved promise; assert the button is
  disabled, resolve, close with Escape, expect focus on the button). If it passes
  on the base commit, H1 is not the cause: keep it as a regression test, and the
  fix path is H2 as above, validated by the loaded-run repetition (30+ runs
  before and after). If neither H1 nor H2 reproduces, apply the ref-based restore
  anyway, report the limit of the evidence in the implementation notes, and do not
  claim root cause.
- `the_sheet_traps_focus_and_cancels_without_mutating_the_draft` keeps its name
  and intent; its body changes only if H2 is confirmed (waiting for focus instead
  of assuming it after `findByRole`).
- Contribution to SYS-005: the draft sheet focus test passes on every run.

## Phase logger-retry

Goal: remove the intermittence of the logger loading/retry/autosave test.

- Rename it to
  `loading_empty_error_retry_and_failed_autosave_retain_input_with_unload_guard`.
- Candidates to confirm by reproducing under saturated CPU (repeat the file at
  least 30 times before and after): `sessions.lastTime` is not mocked in that
  test, so the logger issues a real `fetch` whose rejection lands at an
  arbitrary time (compare the neighbouring tests, which mock it); the chain of
  five consecutive `findBy*` waits each limited by the 1000 ms default; state
  updates arriving outside `act`.
- Fix according to what reproduces: mock `lastTime` in the test; wait on
  conditions with an explicit `timeout` only where an async step is truly slow;
  touch `app/sessions/SessionLogger.tsx` only if the repro shows a real defect
  there (for example a state update after unmount), and say so in the findings.
  `tests/setup.ts` is shared by every test and is out of scope: all changes stay
  in the test file.
- If the failure cannot be reproduced in 30 loaded runs, apply the `lastTime`
  mock (a certain source of nondeterminism) and record the limit of the evidence
  instead of claiming root cause.
- Contribution to SYS-005: the session logger retry test passes on every run.

## Verification parts

| Case | Task contribution | Tests |
| --- | --- | --- |
| SYS-005 | Node pin and guard, the two stabilized tests with their root-cause fixes | the five links in the YAML; they pass at the tested commit |

SYS-005 also has a manual verification (`Web: Manual`): repeated runs on Node 24.
That belongs to delivery. As task evidence the implementer runs the full suite 20
times under CPU load and reports the count of passes in the implementation notes.

## Impact and regression

- `app/sessions/StartRoutine.tsx` and `DraftSheet.tsx` change behavior (focus
  restoration), and `SessionLogger.tsx` may change only if the logger repro shows
  a real defect there; `DraftSheet` is used only by `StartRoutine`. Regression cases
  SYS-003 and SYS-004 (home page and health) are in the list because
  `package.json` is touched; `npm run build` and `npm run typecheck` must still
  pass.
- No persisted data and no contracts are involved, so no phase declares data
  changes (`changes_data: false`).
- Review dependencies: the three phases touch disjoint files and none relies on
  another's result, so each declares `review_depends_on: []`.
- Until Node 24 is installed in the environment that runs the suite (D11), the
  guard test fails there by design.
