# T01 fitos-web: Reverify the shell tab cases against four tabs

## Audit

Base: `develop` of fitos-web at `e9bf109` (the integration of 12bc T03). Frozen revision `2e9298c` of `nav-four-tabs`. The proposal changes only the wording of NAV-R01, NAV-001, NAV-002 and NAV-003 in the spec: the shell shows four member tabs (Hoy, Entreno, Progreso and Nutrición, the fourth tab of NUT-R06) instead of three. The product already behaves this way since propose 10a: `app/shell/destinations.ts` lists the four tabs and `Sidebar.tsx`, `Rail.tsx` and `BottomBar.tsx` render that list. I checked it by hand in the running stack on 2026-12-09: the sidebar at 1280 px, the icon rail at 768 px and the bottom bar at 390 px show the four tabs and the profile link opens `/app/ajustes`.

Pinned code: Vitest + Testing Library + jsdom (`tests/*.test.tsx`, Node >= 24). `tests/shell.test.tsx` already has three tests named `the_sidebar_lists_the_three_tabs_and_the_profile_opens_ajustes`, `an_icon_rail_shows_the_three_tabs_from_768_to_1023` and `a_bottom_bar_shows_the_three_tabs_below_768`, which assert only the first three links (and the layout rules), plus `nutricion_is_the_fourth_tab_in_the_sidebar_rail_and_bottom_bar`, which asserts the exact four links in the three navigations (NUT-028). Cases: NAV-001, NAV-002, NAV-003.

## Decisions

1. **No product code change.** The behavior is already correct; the task adds automated evidence for the corrected wording and leaves the manual verification to delivery.
2. **New tests, old ones untouched.** The three old tests are linked from historical plans (`01-member-identity-strength-logging` T01, `10a-nutrition-minimum` T02) and from the v0.1.0 and v0.3.0 results, so they are not renamed or edited. Three new tests with "four tabs" names are added to `tests/shell.test.tsx`, one per breakpoint, each asserting the exact list of links in order (`Hoy`, `Entreno`, `Progreso`, `Nutrición`) and their hrefs, plus what the case adds: `shellMode` for the size (1280x800 sidebar, 768x1024 rail, 390x844 bottom bar) and, for the sidebar, the profile link `Perfil · Ajustes` pointing to `/app/ajustes`.
3. **No new dependency, no CSS or component change.**

## Impact

Edited: `tests/shell.test.tsx` only. No backend, infra or docs-repo change. No contract change.

## Regression

Run the whole `default` suite on Node 24. Particular attention: the three old shell tests and `nutricion_is_the_fourth_tab_in_the_sidebar_rail_and_bottom_bar` must keep passing. NAV-001, NAV-002 and NAV-003 stay manual at delivery; NAV-004 and NUT-028 are listed as regression context.

## Persisted data

None. The phase declares `changes_data: false`; it edits a test file only.

## Phase shell-tabs

Add to `tests/shell.test.tsx`, reusing the existing `next/navigation` mock and `Shell` render:

- NAV-001 `the_sidebar_lists_the_four_tabs_and_the_profile_opens_ajustes`: `shellMode(1280, 800)` is `sidebar`; the links of the `Navegación lateral` navigation read `Hoy`, `Entreno`, `Progreso`, `Nutrición` with hrefs `/app/hoy`, `/app/entreno`, `/app/progreso`, `/app/nutricion`; `Perfil · Ajustes` has href `/app/ajustes`.
- NAV-002 `an_icon_rail_shows_the_four_tabs_from_768_to_1023`: `shellMode(768, 1024)` and `shellMode(1023, 768)` are `rail`; the links of `Navegación compacta` read the same four labels in order.
- NAV-003 `a_bottom_bar_shows_the_four_tabs_below_768`: `shellMode(390, 844)` is `bottom-bar`; the links of `Navegación inferior` read the same four labels in order.

Delivery verifies the three cases by hand at 1280, 768 and 390 px, as in v0.3.0.
