# T12 fitos-web: attest the scan and design concepts after the agreement change

Shared context. Addresses T06 (scan) and T09 (design concepts), both implemented and integrated, not reopened. Later reviews changed the agreement, and delivery needs a task that covers these cases under the current agreement. This task is adaptation only: no functional change, no contract change (no contract sync point), no persisted data, no new tests. T11 already vendored food-search-api at 8700a03.

Audit: every case maps to a test already declared in `propose.yaml` for T06 or T09, all in `tests/off.test.tsx`. OFF-044, OFF-051 and OFF-052 are manual in the proposal; their automated half is the supplementary test their original plans declared (T06 `over_plain_http_the_page_explains_that_the_camera_is_not_available`, T09 the two concept tests). The manual points stay for delivery. Local-only test names are unchanged.

Impact and regression: nothing is edited. The full vitest suite, `npx tsc --noEmit` and `npx next build` must pass at the tested commit. Regression: OFF-R10, OFF-R11, OFF-R13.

## Phase verify

Verification phase, `changes_data: false`, independent of other phases. No code is changed; the implementation records the tested commit by running the suite. The path `tests/off.test.tsx` is where the linked tests live.

Task parts, all by existing automated tests in `tests/off.test.tsx`:
- OFF-040: `the_camera_reads_a_code_after_an_explicit_tap` (full flow; its manual twin stays for delivery).
- OFF-041: `only_the_digits_of_the_code_are_sent`.
- OFF-042: `a_read_with_a_wrong_check_digit_is_ignored`.
- OFF-043: `the_camera_always_stops`.
- OFF-046, OFF-047, OFF-048, OFF-049: denied camera, unsupported browser or page, desktop typed code only, unreadable code after 20 s, by the test named after each case.
- OFF-044: automated half only, plain HTTP explains and typing works; the real phone read is manual in delivery.
- OFF-051, OFF-052: manifest and states checks of the two concepts; acceptance by the product owner is manual in delivery.
