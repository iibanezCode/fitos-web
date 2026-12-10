# T01 fitos-web: Restore each tab's scroll after its content loads

## Audit

Proposal `web-fixes-v041-manual` (frozen at `8647935698e94e538c763f36acf4612fa36b9e88`, no deltas). T01 owns NAV-004 (each tab returns to its own place when the member switches tabs); its verification is manual at delivery, so this task only contributes automated evidence.

Manual evidence at 390 px: Nutrición recipe detail scrolled to 248 px and Hoy to 208 px. After alternating tabs each route kept its URL (the remembered href works) but both scroll positions were 0.

Code at the base: `app/shell/useTabMemory.ts` remembers `{href, scrollY}` per tab when switching away, pushes the remembered href with `{scroll:false}`, and in an effect on `[pathname, query]` calls `requestAnimationFrame(() => window.scrollTo(0, offset))` once. Both Hoy and the recipe detail render a loading state and fetch their content on the client, so on that first frame the document is shorter than `offset` and the browser clamps the scroll to 0. The memory is never retried. The existing test mocks `requestAnimationFrame` to run synchronously with a fixed scroll and cannot see this.

## Decisions

1. Keep the memory model and the navigation flow unchanged. Only the restore changes: after the target route is reached, attempt `window.scrollTo(0, offset)` and keep retrying on later animation frames while the achieved `window.scrollY` is below `offset` and the document can still grow, for a bounded time (about 2 s) and a bounded number of frames.
2. Exact predicate. The first `window.scrollTo(0, offset)` stays unconditional on the first animation frame after the target route is reached (including offset 0), exactly as at the base. After each attempt, schedule another frame while `Math.abs(window.scrollY - offset) >= 1` and less than 2000 ms have elapsed since the route was reached (measured with `performance.now()`). No attempt to observe whether the document "can grow": the time bound is the only limit besides reaching the offset.
3. Cancellation semantics. The pending animation frame id and the interaction listeners belong to one handle kept in a ref owned by the hook. The handle is cancelled only by: reaching the offset, the time limit, a `wheel`, `touchstart` or `keydown` event on `window`, unmounting the Shell (a dedicated mount-only effect), or the next `navigate()` call. It is not cancelled by the cleanup of the `[pathname, query]` effect, because that effect nulls `pending` before scheduling and a React strict-mode dev double invocation (mount, cleanup, mount; Next uses strict mode by default) would otherwise cancel the first run and find `pending` already null. A rerender with the same href must neither restart nor lose a restore in progress.
4. Back/forward browser navigation is not changed; NAV-004 concerns switching tabs.

## Impact and regression

Edited: `app/shell/useTabMemory.ts`, `tests/tab-memory.test.ts`. No data, API, token or CSS change (`changes_data: false`). Regression: the whole web `default` suite, the Dockerfile build and typecheck, and the existing tab-memory tests including `nutrition_tab_remembers_its_selected_date`. jsdom cannot prove real layout; the test simulates a document whose reachable height grows after arrival. The real check at 390 px is manual at delivery.

## Phase scroll-restore

Add `a_tab_restores_its_scroll_once_its_content_is_tall_enough` to `tests/tab-memory.test.ts` first (red at the base): `scrollTo` is mocked to clamp to a simulated `maxScroll` that is 0 at arrival and grows later; animation frames are driven manually; the test asserts the final `scrollY` equals the remembered offset after the content grows, that retries stop once reached, and that a user `wheel` event cancels pending retries. The test `the_scroll_restore_stops_on_wheel_touch_keydown_unmount_and_a_newer_navigation` covers each cancellation path (wheel, touchstart, keydown, unmount, a second `navigate()` call) by asserting no further `scrollTo` after the event, and `the_scroll_restore_survives_a_rerender_with_the_same_href` rerenders (and strict-mode double-invokes the mount effects via `React.StrictMode`) while a restore is pending and asserts the offset is still reached once the content grows. The existing `each_tab_returns_to_its_own_stack_and_scroll` keeps the unconditional first call at offset 0. Then implement the retry in `useTabMemory.ts` so it passes, keeping the existing tests passing, and run the full suite, `tsc --noEmit` and the Dockerfile build.
