# T03 fitos-web: Keep the pending tab scroll across the session-guard remount

## Audit

Proposal `web-fixes-v041-manual`, reviewed to revision `2bd3342c6006ed15a2104b50365a50ae980c6f09`. T03 `addresses` T01 (integrated at fitos-web `0fbb54d0`, which stays unchanged) and owns NAV-004 again.

T01 made the scroll restore retry until the offset is reachable, but the rebuilt Compose stack at fitos-web `054df8e` still fails NAV-004 at 390 px: Hoy remembered 150 px, a recipe detail 248 px; switching tabs restored both URLs and left `scrollY` at 0 after more than a second although the document was tall enough (max scroll 552 and 1460). An instrumented `window.scrollTo` recorded no call at all after the tab click, so the restore never started.

Root cause: `app/auth/SessionGuard.tsx` re-runs the session check whenever `pathname + query` changes and, while `state.key !== key`, renders only "Comprobando tu sesión…" instead of its children. `app/app/layout.tsx` places `Shell` inside `SessionGuard`, so every route change unmounts the whole Shell and mounts a fresh one once the check resolves. `useTabMemory` kept the pending `{href, scrollY}` in a `useRef`, so the new Shell instance starts with `pending.current === null` and never restores. The module-level `Map` in `tab-memory.ts` survives, which is why the URLs came back. The T01 unit tests never remount the Shell, so they did not see it. T01's plan and its independent review did not examine `SessionGuard`; that gap is recorded here.

## Decisions

1. Module state in `tab-memory.ts` holds `pending = {href, scrollY, at}` (with `at = performance.now()`), exposed as `setPending(next)`, `peekPending(href)` (returns the entry only if the href matches and it is younger than `PENDING_MS = 5000`), `clearPending()` and `reset()` (clears it too). `navigate()` calls `setPending`; the `[pathname, query]` effect, which also runs on mount of a new Shell, calls `peekPending(href)` and starts the restore without consuming it.
2. Lifecycle that survives React strict-mode effect replay (mount, cleanup, mount; Next uses strict mode by default). The pending entry is cleared only when a restore finishes or the member takes over: reaching the offset, the 2 s limit, or a `wheel`/`touchstart`/`keydown` event. Cancelling a restore because the Shell instance unmounts (the mount-only cleanup effect, which also runs in the strict-mode replay) cancels the frame and listeners but leaves the pending entry, so the second effect pass peeks it again and restarts the restore. A restore handle remains a per-instance `ref`; an old Shell's cleanup therefore only cancels its own handle and cannot cancel a restore started by the new instance.
3. Bounded lifetime. The pending entry is discarded by: `navigate()` (it overwrites, or clears in the same-href shortcut branch where the scroll is applied directly), `reset()`, `clearPending()` when an effect runs at a href different from the pending one (a redirect after a 401/onboarding, a discard dialog, logout and login all end on another href, so a stale offset can never restore later), completion or member interaction as in 2, and expiry after 5 s, which is longer than the session check but shorter than any later unrelated visit.
4. Keep T01's retry (unconditional first `scrollTo`, retry while the distance is at least 1 px and under 2000 ms) and its cancellation unchanged. Do not change `SessionGuard` or the auth flow.

## Impact and regression

Edited: `app/shell/tab-memory.ts`, `app/shell/useTabMemory.ts`, `tests/tab-memory.test.ts`. `changes_data: false` (in-memory only). Regression: all tests in `tests/tab-memory.test.ts`, `tests/routine-editor.test.tsx` (uses `useTabMemory`) and the full web suite, plus typecheck and the Dockerfile build. jsdom cannot reproduce the real guard; the new test simulates it by unmounting and remounting `Shell` between the tab click and the arrival at the new route. The real check is manual at delivery at 390 px (Hoy and the Nutrición recipe detail, switching tabs both ways).

## Phase pending-survives-remount

Add first (red at the current base where `pending` is a hook `useRef`) to `tests/tab-memory.test.ts`, reusing the existing `loadingPage` helper style with a manual `requestAnimationFrame` queue and a clamped `scrollTo`. The tests mount and unmount `Shell` explicitly to reproduce the observed SessionGuard remount: click the tab, unmount the old Shell, mount a new Shell at the target pathname, flush frames while the page is short, then grow it.

- `the_tab_scroll_is_restored_after_the_shell_remounts`: the remembered offset is reached after the remount and no restore frame stays queued.
- `the_remounted_shell_restores_under_strict_mode`: same, with the new Shell wrapped in `StrictMode` (effect replay), asserting the offset is still reached.
- `an_old_shell_cleanup_cannot_cancel_the_new_restore`: mount the new Shell first, then unmount the old one, and assert the restore still completes.
- `a_mount_at_another_href_discards_the_pending_scroll`: mount a Shell at a different href (no scroll call), then at the original href, and assert no restore happens.
- `navigate_clears_a_stale_pending_scroll`: click one tab, then another before the first arrives, mount at the first tab's href and assert no scroll to its offset; and the same-href shortcut leaves no pending entry.
- `an_expired_pending_scroll_is_ignored`: with `performance.now` advanced by more than 5 s between the click and the mount, nothing is restored.

Then implement decisions 1-3, keep every existing test in the file green, and run the full suite, `tsc --noEmit` and the Dockerfile build.
