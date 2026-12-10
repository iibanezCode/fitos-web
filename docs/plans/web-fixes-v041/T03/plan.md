# T03 fitos-web: One-line Día summary on mobile

## Audit

Base: fitos-web `2fdc8b48e7e56286ab97fc8401b19f3151567022` (T02 integrated); proposal review revision `84fe374b7ea101cb38251c23ce92eea8cb938d5c` (`proposal_changed: false`). T03 depends on T02 and owns TGT-018 (modified: the summary stays visible while meals scroll, collapsing to one line on mobile; editor and history follow the shell patterns). Verification of TGT-018 is manual at delivery, so this task contributes automated evidence only.

At the base, `app/nutrition/DaySummary.tsx` with a target renders `<section class="nutrition-summary">` containing an `<h2>Resumen del día</h2>`, a `.nutrition-summary-line` (the "Te quedan N kcal" strong plus a "Ver detalle" button, `flex-wrap: wrap`) and the `dl.nutrition-summary-grid` detail with `data-collapsed="true"` until expanded. `app/nutrition/nutrition.css` already makes `.nutrition-summary` `position: sticky; top: 0`, hides the grid below 768 px while collapsed and shows the button only below 768 px. No ancestor in `app/shell/shell.css` sets overflow or a sticky top bar, so sticky holds against the page scroll. The defect: below 768 px the collapsed summary is not one line. The heading occupies its own row and the strong text plus button may wrap onto a second row; an expanded detail grows without bound and can cover the meals. The without-target summary (`Definir objetivo`) is outside TGT-018's "given a member with a target" and stays unchanged.

T02 decision carried in: the root no longer forces `light`; a signed-in member's saved light or dark profile theme prevails (ACC-R03/ACC-009) and public pages follow the system. T03 adds no colors, only uses existing tokens (`--action-soft`, `--text-*`), and changes no theme code. For the manual light/dark check on Día and Objetivo, set the saved theme in Preferencias (the signed-in view does not follow the system scheme) and reload at 1280, 768 and 390 px; do not rely on switching the OS scheme.

## Decisions

1. Below 768 px, make the collapsed summary one visual row: the `h2` is visually hidden (screen-reader-only styles; the section keeps `aria-label="Resumen del día"` and the heading stays in the accessibility tree), `.nutrition-summary-line` is `flex-wrap: nowrap`, the strong text is `min-width: 0` with `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, and the button stays `min-height: 44px`, no shrink. Reduce the section padding on mobile.
2. Bound the expanded state: below 768 px the sticky section gets `max-height` (about 60vh) with `overflow-y: auto` so expanding "Ver detalle" never hides the meals completely.
3. At 768 px and above nothing changes (line and full grid stay as today; button hidden). Keep `position: sticky; top: 0`.
4. Keep the DOM contract the existing tests rely on (`region` name, `dl` with `data-collapsed`, button `aria-expanded`/`aria-controls`). Only add a class on the `h2` if needed for the screen-reader-only rule; no prop, API or type changes.

## Impact and regression

Edited: `app/nutrition/DaySummary.tsx` (at most a class on the heading), `app/nutrition/nutrition.css`, `tests/tgt-target.test.tsx`. `changes_data: false`: no persisted data, storage, migration or API payload is touched. Regression: the Día and Objetivo tests in `tests/nut-day.test.tsx` and `tests/tgt-target.test.tsx`, plus the whole web `default` suite on Node 24, and the Dockerfile build and typecheck as technical checks. ACC-009 stays the regression guard that no theme code changed. The shared `nutrition.css` also styles Recetas and add flows, so the edit is limited to selectors beginning `.nutrition-summary` inside the existing media query.

TGT-018 task part: the new automated test reads `nutrition.css` and asserts the sticky rule, the `max-width: 767px` rules for the hidden heading, nowrap line and bounded height, and the `min-width: 768px` rule that hides the button; the existing `objetivo_and_the_d_a_summary_work_at_three_widths` keeps covering collapse and expand behavior. jsdom and CSS inspection do not prove rendered line count; the one-line result, sticky behavior while meals scroll, light and dark, and the Objetivo editor and history are checked manually at delivery at 1280, 768 and 390 px.

## Phase summary-line

Add `the_day_summary_is_one_line_on_mobile` to `tests/tgt-target.test.tsx` first (red against the base CSS), then change `app/nutrition/nutrition.css` (and, only if required, one class on the `h2` in `DaySummary.tsx`) so it passes. The test asserts, from the CSS source, the mobile selectors from Decisions 1-2, that the desktop button-hiding rule and the sticky rule remain, and, rendering `Day` with a target, that the region, heading text, `Ver detalle` button and collapsed `data-collapsed="true"` grid are intact. Then run the two linked TGT tests, `tests/nut-day.test.tsx`, the full suite and the Dockerfile build and typecheck. Do not touch `ProfileProvider`, `layout.tsx`, tokens or any other task's paths.
