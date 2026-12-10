# T02 fitos-web: Style the Objetivo editor and history like the shell

## Audit

Proposal `web-fixes-v041-manual` (frozen at `8647935698e94e538c763f36acf4612fa36b9e88`, no deltas). T02 owns TGT-018: the summary stays visible while the meals scroll, collapsing to one line on mobile, and the editor and history follow the shell patterns. The Día half already passed at 390 px; the Objetivo half failed in the manual delivery (`release/v0.4.1/orca-tgt018-mobile.png`): native unstyled inputs and buttons, and history text running together ("…30,0 gDesde el…Activo").

Root cause at the base: `app/nutrition/nutrition.css` already contains `.nutrition-target-form`, `.nutrition-target-field`, `.nutrition-target-history` and badge rules, but `Objetivo.tsx`, `TargetForm.tsx` and `TargetHistory.tsx` never import it. The stylesheet is imported only by Day, AddFood, Recipe* and LabelManager, so a direct load of `/app/nutricion/objetivo` ships without it (the screenshot shows even the card borders missing). That also explains the run-together history: the flex gap on `.nutrition-target-history li` is part of the same missing sheet.

## Decisions

1. Import `./nutrition.css` from `app/nutrition/Objetivo.tsx`, like the other nutrition screens.
2. In `nutrition.css`, add a separate `@media(max-width:767px)` block (not merged into the existing block that contains `.nutrition-summary-title`, so the regex in `the_day_summary_is_one_line_on_mobile` keeps matching it) that stacks `.nutrition-target-history li` in a column with a gap. Justification: the base already has `display:flex; flex-wrap:wrap; gap` on the item, and the missing import explains the run-together text. But with `justify-content:space-between` and wrap, the long values span (about 60 characters) plus the date and the "Activo" badge can still share rows unevenly at 390 px. The column rule gives a deterministic order (values, date, badge). It is a defensive layout choice, so it is confirmed by the manual 390 px check and dropped if the rendered base layout already reads correctly.
3. The accepted 10bc concept-01 (Objetivo) already draws the styled editor and history, so the concept is not changed. Its manifest first deviation says DESIGN.md "debe registrar" the concept; DESIGN.md now lists both 10bc concepts (docs commit b753cc4), so replace that sentence in `docs/design/concepts/10bc/manifest.json` (both entries) with a statement that it is registered, keeping the "DESIGN.md" mention the gate test requires.
4. No change to the Día summary, tokens, theme code or API.

## Impact and regression

Edited: `app/nutrition/Objetivo.tsx`, `app/nutrition/nutrition.css`, `docs/design/concepts/10bc/manifest.json`, `tests/tgt-target.test.tsx`. `changes_data: false`. Regression: `objetivo_and_the_d_a_summary_work_at_three_widths`, `the_day_summary_is_one_line_on_mobile`, `tests/design-gates.test.ts`, the whole `default` suite, `tsc --noEmit` and the Dockerfile build. The shared sheet also styles Recetas, so the CSS edit is limited to `.nutrition-target-history` selectors. The Día tests `objetivo_and_the_d_a_summary_work_at_three_widths` and `the_day_summary_is_one_line_on_mobile` are regression guards for the summary half of TGT-018 only and add no Objetivo editor or history evidence. Every automated check here is CSS-source or import text plus jsdom, which does not apply CSS and cannot prove rendering; the rendered editor and history at 390 px are bound to the manual TGT-018 delivery check, not to these tests. jsdom does not apply CSS; the rendered result at 1280/768/390 px light and dark is the manual delivery check.

## Phase objetivo-styles

Add to `tests/tgt-target.test.tsx` first (red at the base): `the_objetivo_route_loads_the_nutrition_styles`, which asserts that `app/nutrition/Objetivo.tsx` imports `./nutrition.css`; and `the_target_history_separates_values_and_dates`, which asserts the mobile `.nutrition-target-history li` column rule from the CSS source and that a rendered history item keeps values, dates and badge as separate elements. Then make the changes above and run the linked tests, the full suite, typecheck and Docker build.
