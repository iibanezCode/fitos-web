# T02 fitos-web: Follow the system scheme without overriding a saved theme

## Audit

Base: fitos-web `d173fe964e1310aec617f3e14b4882664a984786`; frozen proposal revision `971166d2b6bad2cac3f1fa489063d965d2c55f66`. T02 owns NAV-011 and contributes the REC-021 regression check. The proposal review resolved finding `fitos-web-T02-F4547b4517e5149fdb5edc267842bcee8` with Igor's decision to preserve a signed-in member's saved light or dark choice. NAV-R05 now applies the system scheme only when no saved member theme is active; NAV-011 checks public screens. ACC-R03 and ACC-009 remain unchanged.

At the pinned base, `app/layout.tsx` sets `<html class="light ...">`. `app/design/tokens.css` declares light values on `:root`, dark values under `@media (prefers-color-scheme: dark) { :root:not(.light) ... }`, and explicit `.dark` and `.light` branches. Thus the fixed root class blocks the system branch on public pages. `app/account/ProfileProvider.tsx` applies the stored `profile.theme` to signed-in pages; `tests/preferences.test.tsx::dark_theme_choice_is_saved_and_applied` checks that choice survives a new mount. Removing only the root layout's fixed `light` class leaves this explicit preference behavior intact.

The existing `tests/rec-recipes.test.tsx::recetas_and_its_editor_work_at_three_widths` checks recipe list/detail/editor structure and mobile CSS rules, but does not render real CSS at three viewports or prove either color scheme. REC-021's visual 1280/768/390 px, light/dark check remains manual at delivery. The color change is global, so Recetas must be included in that review even though its component and CSS need no planned edit.

## Decisions

1. Remove only the hardcoded `light` token class from the root `<html>` in `app/layout.tsx`; preserve the Geist and Newsreader variable classes. Keep the existing token values and `prefers-color-scheme` branch in `app/design/tokens.css`.
2. Keep `ProfileProvider`, the profile's saved `light`/`dark` field, and Preferencias unchanged. On signed-in pages, the saved choice takes precedence over the system under ACC-R03/ACC-009. This task does not add a `system` profile choice or change a backend contract.
3. Add `tests/design-gates.test.ts::the_color_scheme_follows_the_system_preference`. It checks that the root layout no longer emits a fixed `.light` or `.dark` class, that the font variable classes remain, and that `tokens.css` has a dark media branch for an unforced root while retaining explicit theme selectors. This is a structural gate; the browser's computed colors and absence of clipping are checked manually at delivery.

## Impact and regression

Only `app/layout.tsx` and `tests/design-gates.test.ts` are edited. The phase declares `changes_data: false`; no profile, storage or migration changes are made. Run the full web `default` suite on Node 24, including `tests/preferences.test.tsx`, `tests/rec-recipes.test.tsx`, and the new NAV-011 test. Run the Dockerfile build and typecheck as technical checks. ACC-009 is the explicit regression guard. A fixed light class in a design concept is a review control for that concept, not the live root layout; concept files are outside this task.

NAV-011 contributes the new linked automated test. Its manual delivery point opens public pages such as Entrar and Registro without an active member theme while the system changes dark to light, and checks their computed dark/light tokens. REC-021 contributes the existing linked automated structural test; its manual delivery point reviews Recetas, detail and editor at 1280, 768 and 390 px in light and dark, checking shell patterns, mobile stacking, editor steps and clipping. For signed-in Recetas, use a saved dark or light preference rather than assuming it follows the system.

## Phase scheme

Remove the literal `light` class from `<html>` in `app/layout.tsx`. Keep font classes, `lang="es"`, metadata and the rest of the layout. Add the named design-gate test using source and CSS inspection at the pinned paths; assert the root class expression contains the two font variables and no literal theme class, and assert the dark media selector and explicit `.dark`/`.light` token branches remain. Run the targeted NAV-011 test, the existing REC-021 structural test and ACC-009 preference test, then the full suite and Dockerfile build/typecheck. Do not treat jsdom or source inspection as proof of computed browser colors: those are checked by the proposal's manual points at delivery.
