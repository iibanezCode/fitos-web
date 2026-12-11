# T13 fitos-web: pin session-api after the finish response clarification

Shared context. Addresses T11 and T12 (both implemented, not reopened). The web copy of `session-api` is at 877ed14 (sha f583c988...); the proposal base is 0d58d41773dfa20d6985034888ef7d8e6ee5b23e (sha 070d9263059a33ba58c356a4e67bd902b15c32cd4712138847e3e1d464ddc69f), which only clarifies that `session` in the finish response always includes its `id` (decision D26). No behavior change, no persisted data, no migration; the web already reads `session.id`.

Audit: the only test pinning the session-api revision is `tests/routines-api.test.ts::the_routines_contract_is_vendored_at_the_proposal_revision`, which also pins routines-api.md and history-api.md at 877ed14; those two stay unchanged. Nothing else reads `contracts/session-api.md` or its lock entry (to be confirmed by grep in tests/, app/).

Impact and regression: contract markdown, lock and one test file only. Full vitest suite, `npx tsc --noEmit` and `npx next build` must pass. SES-R05, SES-R06, RTN-R04 and NAV-R06 stay covered by the existing tests.

## Phase contracts

Let the helper sync `contracts/session-api.md` and `contracts.lock` to 0d58d41 (SES-019 carries the contract point; never edit by hand). Then repin the vendoring test: change only the session-api.md entry to sha `070d9263059a33ba58c356a4e67bd902b15c32cd4712138847e3e1d464ddc69f` and revision `0d58d41773dfa20d6985034888ef7d8e6ee5b23e`, keeping the routines-api and history-api entries. Independent of any other phase.

Task parts, all by existing automated tests, no test added beyond the repin:
- SES-032: the repinned vendoring test (consumer side of the session/history contracts).
- SES-019: `tests/ses.test.tsx` free session start test, which carries the session-api contract point.
- NAV-021, NAV-022, NAV-023: `tests/nav.test.tsx` hero and empty state tests.
- SES-035 to SES-040: `tests/ses.test.tsx` tests named after each case.
- SES-041: supplementary automated test `the_free_session_screens_follow_the_shell_patterns`; the three widths in light and dark stay manual for delivery.
- RTN-020, RTN-025: `tests/rtn.test.tsx` tests.
