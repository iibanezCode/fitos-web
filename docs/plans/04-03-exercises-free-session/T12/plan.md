# T12 fitos-web: pin history-api after the review

Shared context. Addresses T11 (implemented, not reopened). The web copy of `history-api` is at b8d757e (sha a57781c3...) while the agreement is at 877ed140cb5cca1624d38586fec707a289180a89 (sha b1264b28...); no point referenced it, so the helper never synced it (decision D25). No behavior change, no persisted data, no migration. Open notes N-01 (Detalle link, D10) and N-02 (shape of session in finish) are product questions and are not touched.

Audit: the only test pinning contract revisions here is `tests/routines-api.test.ts::the_routines_contract_is_vendored_at_the_proposal_revision`, which checks sha256 and lock entries of routines-api.md and session-api.md at 877ed14. Nothing else reads `contracts/history-api.md` or its lock entry (to be confirmed by grep in tests/, app/ and scripts/).

Impact and regression: contract markdown, lock and one test file only. Full vitest suite, `npx tsc --noEmit` and `npx next build` must pass. SES-R05, SES-R06, RTN-R04 and NAV-R06 stay covered by the existing T09/T11 tests.

## Phase contracts

Copy `contracts/history-api.md` from fitos-docs at the agreement revision and update `contracts.lock` with the helper's sync (never by hand). Then repin the vendoring test: add `['history-api.md','b1264b28832c319fd0ab70a454d4840eb575a4f2591ae66ad318306c6d683688','877ed140cb5cca1624d38586fec707a289180a89']` to the file list, keeping the existing two entries. Independent of any other phase.

Task parts, all by existing automated tests, no test added beyond the repin:
- SES-032: the repinned vendoring test (history-api contract point, consumer side; producer is backend `tests.test_ses::test_history_lists_a_free_session_with_its_name`).
- NAV-021, NAV-022, NAV-023: `tests/nav.test.tsx` hero and empty state tests.
- SES-019, SES-035 to SES-040: `tests/ses.test.tsx` tests named after each case.
- SES-041: supplementary automated test `the_free_session_screens_follow_the_shell_patterns`; the three widths in light and dark stay manual for delivery.
- RTN-020, RTN-025: `tests/rtn.test.tsx` tests.
