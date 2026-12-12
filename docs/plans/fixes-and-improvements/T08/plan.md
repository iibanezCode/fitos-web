# Plan T08 (fitos-web): regression guards for the Comunidad row layout and the chart axis gutter

Cases: TRP-034, TRP-020, COM-069, COM-070, COM-080, COM-076, COM-081 (the cases of T06 and T07). T08 adapts T04 and T06 so the delivery has current implementations of both. Product behaviour does not change: no component, CSS, API, contract or persisted data is touched (`changes_data: false`). TRP-034, TRP-020 and COM-076 stay manual and are executed at delivery; this task adds no manual marks. The only deliverable is two extra regression tests that are not linked to any case point.

## Audit (pinned code)

- `app/community/community.css` carries the Comunidad row contract after T07: handles stay on one line with an ellipsis (`.community-list .community-handle`), the date stays on one line (`.community-list .community-date`), the request text column has a floor (`li.community-request > div { flex: 1 1 12rem; min-width: min(12rem, 100%) }`) and the avatar initials are centred (`.community-avatar` inline-flex, `.community-friend .community-avatar` flex, both with `align-items`/`justify-content: center`).
- `app/progress/ChartAxis.tsx` renders the axis labels as absolutely positioned spans plus a hidden in-flow sizer `i.bar-chart-axis-size` holding every label; `app/progress/training.css` sizes the first grid column as `max-content` so the column is as wide as the widest label and no label starts left of the chart.
- Existing tests already assert parts of both contracts inside the case tests (`comunidad_works_at_every_width_and_theme`, `the_cardio_block_works_at_three_widths`). Those stay untouched; the new tests pin the whole contract by name so a regression is reported under a name that says what broke.

## Decisions

1. Two new tests, named after what they guard: `comunidad_row_layout_contract_is_pinned` in `tests/com.test.tsx` and `chart_axis_gutter_contract_is_pinned` in `tests/trp.test.tsx`. They are extra, not linked to a case point. No test linked to a case is renamed or altered.
2. Both tests read the stylesheet text (jsdom has no layout) and assert key declarations with regexes in the style of the existing tests; the chart test also renders `ChartAxis` to check the sizer holds the same labels as the visible spans.
3. No behaviour or stylesheet change. If a guard fails against the current code, that is a finding, not something to fix here.

## Phase regression-guards

Files: `tests/com.test.tsx`, `tests/trp.test.tsx`.

- `comunidad_row_layout_contract_is_pinned` asserts in `community.css`: `.community-list .community-handle` has `min-width: 0`, `white-space: nowrap`, `overflow: hidden`, `text-overflow: ellipsis` and `overflow-wrap: normal`; `.community-list .community-date` has `white-space: nowrap`; the `li.community-request > div` rule has `flex: 1 1 12rem` and `min-width: min(12rem, 100%)`; `.community-avatar` and `.community-friend .community-avatar` centre their initials (`align-items: center; justify-content: center`). It also renders `Requests` and checks the class names the CSS relies on (`community-request` on the li, `community-date`, `community-handle`).
- `chart_axis_gutter_contract_is_pinned` asserts in `training.css`: `.bar-chart` grid first column is `max-content` followed by `minmax(0,1fr)`, `.bar-chart-axis` is `position: relative` with `white-space: nowrap` and `text-align: right`, its spans are absolutely positioned at `right: 0`, and `.bar-chart-axis-size` is in-flow `display: block; height: 0; overflow: hidden; visibility: hidden`. It renders `ChartAxis` with a wide label (`1 h 40 min`) and checks that the hidden sizer contains the same labels as the visible spans and the root is `aria-hidden`.

Task contribution to each case (`verification_parts`): the seven case tests keep their names and keep passing; the two new tests are linked as phase `test_links`. Manual validation of TRP-034, TRP-020 and COM-076 is at delivery.

## Impact and regression

Tests only. The full web suite, lint and typecheck must pass. No persisted data, so no existing-data test applies.
