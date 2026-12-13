# Plan T02 (fitos-web): foundations — palette and depth tokens, scale, Fraunces and Figtree, base, metadata and icons

Proposal `nature-overhaul` (frozen revision 391c56d), base 535a957 (develop with
web T01 integrated). Cases: DSN-001, DSN-002, DSN-003 (DSN-R01), DSN-004, DSN-005
(DSN-R02), DSN-006 (DSN-R03), DSN-018 (DSN-R08). Sources: DESIGN.md v3.0 «FitOS
Nature» (Token Architecture, Color, Measured contrast, Typography, Identity and
Metadata, Depth system, Motion, Layers, sizes and icons), decisions D03, D04, D06,
D07, D08 and D23, and the measured palette in the workspace
(`assets/design-overhaul-inventario/paleta-final.json`, `PALETA-CONTRASTES.md`).

No persisted data, contract or backend change (`changes_data: false` in every
phase). No Recharts, no Stitch. The running Docker stack is not touched.

## Audit (base 535a957)

- `app/design/tokens.css` has four blocks with the 24 roles of the Mineral palette:
  `:root` (light), `@media (prefers-color-scheme: dark) { :root:not(.light) }`,
  `.dark` and `.light`. White surfaces exist in light (`surface-card`,
  `surface-raised`, `on-action` = `#FFFFFF`). No shadow, halo or scrim token exists.
- `app/design/scale.css` holds `--font-display: var(--font-newsreader), serif`,
  `--font-body: var(--font-geist), sans-serif`, radii xs–xl and full, spacing xs–xxl.
  No type scale, control height, icon, z-index or motion token.
- `app/design/base.css` sets body 14/22 in `--font-body`, h1–h3 in `--font-display`,
  h1 36/42 (30/36 below 768 px), h2 24/32, links, focus ring and `.tabular-nums`,
  several declarations per line. No sr-only, no reduced-motion rule.
- `app/layout.tsx` loads Geist and Newsreader with `next/font/google` and puts both
  `.variable` classes on `<html>`; metadata is `{ title: "FitOS" }`; no viewport
  export; no `app/icon.*`, `app/apple-icon.*`, manifest or `public/` folder.
- App CSS var() references: everything resolves except `--status-error` (four uses:
  three in `app/nutrition/nutrition.css` — invalid field border, OFF error border and
  OFF flag colour — and one in `app/progress/progress.css:24`,
  `.target-sheet input[aria-invalid=true]`), `--border`, `--surface` and `--text` (with `#b5b5b5`, `#fff` and
  `inherit` fallbacks in `.assistant-action`, `app/assistant/assistant.css`; the dark
  bug of D13), and `--font-newsreader`/`--font-geist` in scale.css.
- Raw colours in feature CSS: `rgb(0 0 0 / .5)` (`.assistant-delete::backdrop`),
  `#b5b5b5` and `#fff` (`.assistant-action` fallbacks), `rgba(0,0,0,.55)`
  (`.body-dialog::backdrop` in body.css, `.nutrition-dialog-backdrop` in
  nutrition.css). All are backdrops or fallbacks.
- Motion: no `transition`, `animation` or `@keyframes` in any app CSS file today.
- The nine concepts of `docs/design/concepts/01` each link Google Fonts
  `Geist` + `Newsreader` and define `:root { --font-newsreader: "Newsreader";
  --font-geist: "Geist"; }`; the rest of each concept uses `--font-display` and
  `--font-body` from scale.css. The other concept folders (26 concepts; 35 in total
  with the nine of 01) only use
  `--font-display`/`--font-body` and inherit (D07).
- Tests that pin what this task changes: `tests/tokens.test.ts`
  (`light_and_dark_define_the_same_semantic_roles`, `documented_text_pairs_meet_wcag_aa`
  with the old documented ratios, e.g. light text-primary on bg-canvas ≥ 14.9),
  `tests/design-gates.test.ts` `the_color_scheme_follows_the_system_preference`
  (requires `geist.variable` and `newsreader.variable` in the `<html>` className,
  the `:root:not(.light)` media block and top-level `.dark` and `.light`),
  `tests/rtn-lifecycle.test.tsx` (computed contrast of the delete button with
  tokens.css injected, ≥ 4.5 in both themes; with the new palette `on-action` on
  `danger` is far above 4.5 in both). No other test pins the palette, base.css,
  scale.css or the three backdrops.
- The style helper (`tests/style-helper.ts`) is the only way tests read app CSS or
  TS/TSX: `readCss`, `readSource`, `injectStyles`; its guard
  (`the_helper_reads_minified_and_expanded_css_alike`) forbids app path literals
  outside those calls and reserves `appCssFiles()` to SYS-010, but accepts
  `readdirSync("app")` and `readCss(\`app/${name}\`)`.
- `next/font/google` in Next 16.4.6 provides `Fraunces` (variable, axes SOFT, WONK,
  opsz, wght) and `Figtree` (variable wght).

## Decisions

1. **Palette.** The 24 roles take the exact values of `paleta-final.json` (same as
   DESIGN.md front matter) in `:root` and `.light` (light) and in `.dark` and the
   automatic dark block (dark). The 42 documented pairs × 2 themes (84) are
   re-measured by the test; I checked them against the JSON before planning: every
   pair meets its minimum and each computed ratio is within 0.005 of DESIGN.md.
2. **Depth tokens (D04).** Each theme block defines the same seven names:
   `--shadow-carved`, `--shadow-carved-sm`, `--shadow-raised`, `--shadow-raised-sm`,
   `--shadow-halo`, `--shadow-pressed`, `--scrim`, written out with the DESIGN.md
   recipes and the shade/rim/drop tones of each theme (no helper tone variables, so
   the only names are the documented ones). `--shadow-halo` keeps
   `color-mix(in srgb, var(--action-primary) 45%, transparent)` and the
   `rgb(255 255 255 / 0.25)` highlight exactly as DESIGN.md lists.
3. **D23 boundary.** The `@media (prefers-color-scheme: dark) { :root:not(.light) }`
   block stays (T03 removes it with the theme cookie and adjusts the design-gates
   test). In this task it carries the new dark values and the same depth tokens as
   `.dark`, so behaviour does not regress before T03. The new token tests iterate
   over every theme block they find (top-level `:root`, `.dark`, `.light`, and any
   rule in an at-rule of tokens.css) and require the light ones to equal `:root` and
   the dark ones to equal `.dark`, so they stay green when T03 deletes the block.
   `the_color_scheme_follows_the_system_preference` keeps its media-block assertion;
   only its font references change (Phase fonts-identity).
4. **Scale (D04).** scale.css has exactly one top-level `:root` rule, each token
   declared once, nothing in any at-rule. Tokens: `--font-display`
   (`var(--font-fraunces), Georgia, serif`), `--font-body`
   (`var(--font-figtree), system-ui, sans-serif`); type scale `--text-hero` 3.5rem,
   `--text-hero-mobile` 3rem, `--text-h1` 2rem, `--text-h1-mobile` 1.75rem,
   `--text-h2` 1.375rem, `--text-title` 1.1875rem, `--text-figure` 1.125rem,
   `--text-body` 0.9375rem, `--text-small` 0.8125rem, `--text-label` 0.875rem,
   `--text-caption` 0.75rem, `--text-eyebrow` 0.6875rem; radii `--radius-xs` …
   `--radius-2xl` (new, 1.5rem) and `--radius-full`; the existing spacing tokens
   unchanged; `--control-height` 44px, `--control-height-lg` 48px; `--icon-sm` 16px,
   `--icon-md` 20px, `--icon-lg` 24px; `--z-sticky` 10, `--z-nav` 20, `--z-toast` 30,
   `--z-tooltip` 40; `--duration-fast` 120ms, `--duration-base` 150ms,
   `--duration-medium` 200ms, `--duration-grow` 600ms, `--duration-draw` 900ms,
   `--duration-pulse` 1400ms, `--ease-out` ease-out, `--ease-in-out` ease-in-out.
   DESIGN.md says mobile reduces the page title and the hero number by one step;
   a media override of `--text-h1` would declare it twice, so the mobile steps are
   two extra tokens (`--text-h1-mobile`, `--text-hero-mobile`) applied by base.css
   below 768 px («a value that is missing becomes a token first»).
5. **Base.** base.css (one declaration per line, D06): `*, *::before, *::after`
   border-box; body `margin: 0` (kept from the current base.css; no other app CSS
   resets it), `--bg-canvas`, `--text-primary`, `--font-body`, `--text-body`,
   line height 1.375rem, weight 400; `h1, h2, h3` in `--font-display`, weight 500,
   `font-variant-numeric: tabular-nums`; h1 `--text-h1`/2.375rem, h2 `--text-h2`/
   1.75rem, h3 `--text-title`/1.5rem; below 768 px h1 `--text-h1-mobile`/2rem;
   `.figure` (new utility for figures: `--font-display`, 500, `--text-figure`,
   line height 1.1, tabular-nums); `.tabular-nums` kept; links `--action-text`;
   `:focus-visible` 2 px `--focus-ring`, offset 3 px (unchanged); `.sr-only`;
   `@media (prefers-reduced-motion: reduce)` cancelling animation, transition and
   smooth scroll on `*, *::before, *::after` with `!important`, so the backstop wins
   over any class rule (the DSN-006 checker still does not count it, Decision 10). Reading the frozen DSN-004 wording
   «headings and figures in Fraunces with tabular numbers» both ways, headings and
   figures both get tabular numbers.
6. **Fonts (D03).** `Fraunces({ subsets: ["latin"], axes: ["opsz"], variable:
   "--font-fraunces", display: "swap" })` and `Figtree({ subsets: ["latin"], variable:
   "--font-figtree", display: "swap" })`; `<html lang="es" className={\`${fraunces.variable}
   ${figtree.variable}\`}>`. No theme class on `<html>` yet (T03).
7. **Metadata and identity (D08).** `export const viewport: Viewport = { width:
   "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "light dark",
   themeColor: [{ media: "(prefers-color-scheme: light)", color: "#C8AC86" },
   { media: "(prefers-color-scheme: dark)", color: "#262723" }] }` — each theme's
   `bg-canvas`, checked against tokens.css by the test. `colorScheme: "light dark"`
   matches today's behaviour (the automatic dark block still exists until T03).
   `metadata` stays `{ title: "FitOS" }`, with no `manifest` and no `icons` key: the
   icons come from the Next file conventions. No manifest file and no `public/`
   folder. Making `theme-color` follow the theme the member chose (cookie) belongs to
   T03 and is not done here. Both icons are derived only from the approved file
   `assets/design-overhaul-inventario/logo/fitos-app-icon-light.svg` (workspace,
   sha256 `730c09cd384310a0b4f06c916ec53e1ac4c073c1ead68804135ade254ed2e7cd`), whose
   F glyph is already a path (bounding box x 23.42–41.72, y 20.09–44.50, centre
   32.57, 32.30):
   - `app/icon.svg` (favicon, D08: no ring): `viewBox="0 0 64 64"`; an embedded
     `<style>` with `.tile { fill: #44603D }`, `.glyph { fill: #F1EBDD }` (light
     `action-primary`, `on-action`) and `@media (prefers-color-scheme: dark) {
     .tile { fill: #8DB087 } .glyph { fill: #16200F } }` (dark variant; a favicon
     can only follow the browser preference); `<rect class="tile" width="64"
     height="64" rx="14"/>` (the app icon square); `<path class="glyph"
     transform="translate(32 32) scale(1.6) translate(-32.57 -32.3)" d="…"/>` with
     the `d` copied unchanged from the source file (glyph centred, 39 px tall).
   - `app/apple-icon.png` (180×180): copy the source to the scratch directory with
     one edit, `<rect width="64" height="64" rx="14" fill="#44603D"/>` → `rx="0"`
     (nothing else changes; iOS applies its own mask and paints transparent
     corners black), wrap it in `render.html` =
     `<!doctype html><html><body style="margin:0"><img src="app-icon-square.svg"
     width="180" height="180" style="display:block"></body></html>`, and run
     `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new
     --disable-gpu --hide-scrollbars --force-device-scale-factor=1
     --window-size=180,180 --screenshot=<dir>/apple-icon.png file://<dir>/render.html`.
     A trial run produced a 180×180 RGB PNG with the ring and F centred on the
     full-bleed sage square. The implementation records the sha256 of the
     committed PNG in the implementation notes.
8. **01 concepts (D07).** In each of the nine files the Google Fonts link loads
   `Fraunces` (opsz, wght 400–600) and `Figtree` (wght 400–600) instead of Geist and
   Newsreader, and `:root { --font-fraunces: "Fraunces"; --font-figtree: "Figtree"; }`
   replaces the Geist/Newsreader variables, the static stand-in for what next/font
   does in the app. Nothing else in the concepts changes; `--font-display` and
   `--font-body` still come from scale.css. I read DSN-005's «none … redefines their
   variables» as «does not define `--font-geist` or `--font-newsreader`»; the test also
   forbids redefining `--font-display`/`--font-body` so the concepts really go through
   the new variables. The other 35 concepts are untouched and inherit.
9. **Feature CSS (DSN-003).** Value-only edits in place, no reformatting of the
   four files (they are migrated onto app/ui in T08, T09 and T11; D06 one
   declaration per line applies to the new and rewritten files of this task:
   tokens.css, scale.css, base.css). `--status-error` → `--danger` (nutrition.css,
   3 uses; progress.css, 1 use in `.target-sheet input[aria-invalid=true]`); `.assistant-action` border `var(--border-subtle)`, background
   `var(--surface-card)`, colour `var(--text-primary)` without fallbacks; the three
   backdrops → `var(--scrim)`. Allowed var() names in the test: custom properties
   declared in `app/design/tokens.css`, `app/design/scale.css` and `app/ui/ui.css`
   when it exists (T04), plus the two variables the layout's next/font loaders
   declare (`--font-fraunces`, `--font-figtree`, read as `--font-*` string literals
   of `app/layout.tsx` through `readSource`). Raw colours (hex, rgb/rgba, hsl/hsla)
   are allowed only in `app/design/tokens.css`.
10. **Motion (DSN-006).** The check applies to every declaration whose property
    starts with `transition` or `animation` in every app CSS file. A declaration is
    a cancel when its value is `none`, `0s` or `0ms`, or it sits in
    `@media (prefers-reduced-motion: reduce)`. Every other one must (a) sit in
    `@media (prefers-reduced-motion: no-preference)` or have a cancel for the same
    selector in a reduce block of the same file (the universal base rule does not
    count, so the clause cannot pass vacuously), and (b) carry no literal time
    (`\d+m?s`) or easing keyword/function outside `var()`, with its duration from a
    `--duration-*` token and any easing from an `--ease-*` token. There is no motion
    in app CSS today, so the test also runs the checker on fixtures (one bad, two
    good) and asserts the base.css reduce rule.
11. **Test files.** New `tests/design-system.test.ts` holds the four frozen names
    `feature_css_uses_only_defined_tokens`, `the_layout_loads_only_fraunces_and_figtree`,
    `motion_stops_under_reduced_motion`,
    `the_document_declares_the_theme_color_viewport_and_icons`; it imports
    `./style-helper` and reads app files only through `readCss`/`readSource`,
    `readdirSync("app", { recursive: true })` for the file list and module imports
    of `../app/layout`. `tests/tokens.test.ts` gains
    `the_palette_meets_the_measured_contrasts` and
    `both_themes_define_the_same_depth_tokens`; `tests/design-gates.test.ts` gains
    `the_01_concepts_use_the_new_font_variables`. Names exact, one test per name, not
    parametrized. Existing names unchanged; the bodies of
    `documented_text_pairs_meet_wcag_aa` (new documented pairs) and
    `the_color_scheme_follows_the_system_preference` (font references) are updated.

## Impact and regression

- Visual: the whole app switches to the wood/charcoal palette, Fraunces/Figtree,
  body 15 px and the new heading sizes. Screens are rebuilt on app/ui in T04–T14;
  this task only lays the foundations. White surfaces disappear in light.
- Existing feature CSS keeps working: every role name is unchanged, `--font-display`
  and `--font-body` keep their names, existing radius and spacing values unchanged.
- The automatic dark block keeps applying the dark palette when the system is dark
  and no `.light` class is set (unchanged behaviour until T03).
- Selective suite: this task is cross-cutting (tokens, base, layout), so
  implementation runs with `--full-suite`; I will also run `npx tsc --noEmit` and try
  `npm run build` in the task worktree (fonts are downloaded at build time).

## Phase theme-tokens

Rewrite `app/design/tokens.css`, one declaration per line, blocks in the current
order (`:root`, automatic dark block, `.dark`, `.light`), each with `color-scheme`,
the 24 roles (Decision 1) and the seven depth tokens (Decision 2):

| Token | Light | Dark |
| --- | --- | --- |
| shade | `rgba(54, 35, 15, 0.42)` | `rgba(0, 0, 0, 0.62)` |
| rim | `rgba(236, 214, 176, 0.55)` | `rgba(255, 248, 230, 0.07)` |
| drop | `rgba(54, 35, 15, 0.38)` | `rgba(0, 0, 0, 0.6)` |
| `--scrim` | `rgba(36, 24, 9, 0.48)` | `rgba(0, 0, 0, 0.6)` |

In `tests/tokens.test.ts`:
- `documented_text_pairs_meet_wcag_aa`: same assertions, the pair table replaced by
  the DESIGN.md v3.0 text pairs with their new documented ratios.
- `the_palette_meets_the_measured_contrasts` (DSN-001): every theme block has the 24
  roles as `#RRGGBB`; light blocks equal `:root`, dark blocks equal `.dark`; for the 42
  documented pairs (29 text at 4.5, 13 outline/graphic at 3, including the duplicated
  series rows) and both themes the WCAG ratio is ≥ the minimum and within 0.006 of
  the measured value; no light role is `#FFFFFF`.
- `both_themes_define_the_same_depth_tokens` (DSN-002): every theme block defines
  exactly the seven depth names; scale.css defines each scale token of Decision 4
  exactly once, in its single top-level `:root`, none inside an at-rule; tokens.css
  defines none of them.

## Phase scale-base

Rewrite `app/design/scale.css` (Decision 4) and `app/design/base.css` (Decision 5),
one declaration per line. In `tests/design-system.test.ts`, write
`motion_stops_under_reduced_motion` (Decision 10): the checker over every app CSS
file (empty result today), the base.css rule
`@media (prefers-reduced-motion: reduce)` on `*, *::before, *::after` with
`animation: none` and `transition: none`, and fixtures: a transition with `200ms
ease` outside any query fails on both clauses; `transition: transform
var(--duration-base) var(--ease-out)` inside no-preference passes; the same rule at
top level with a same-selector `transition: none` in a reduce block passes.

## Phase fonts-identity

`app/layout.tsx` (Decisions 6 and 7), `app/icon.svg`, `app/apple-icon.png`.
`tests/design-system.test.ts`:
- `the_layout_loads_only_fraunces_and_figtree` (DSN-004): `vi.mock("next/font/google")`
  with `Fraunces` and `Figtree` loaders that return distinct variable classes; render
  `RootLayout` with `renderToStaticMarkup` and parse it: `<html>` carries both
  classes; the loaders were called with `variable: "--font-fraunces"` and
  `"--font-figtree"`; `readSource("app/layout.tsx")` imports `next/font/google`
  and mentions neither Geist nor Newsreader; scale.css maps `--font-display` to
  `var(--font-fraunces)` first and `--font-body` to `var(--font-figtree)` first and
  references no Geist/Newsreader variable; base.css: `body` uses `--font-body`;
  `h1, h2, h3` and `.figure` use `--font-display` with `tabular-nums`.
- `the_document_declares_the_theme_color_viewport_and_icons` (DSN-018): `viewport`
  has `viewportFit: "cover"`, a colour scheme naming light and dark, and two
  theme colours whose media name light and dark and whose colours equal `--bg-canvas`
  of `:root` and `.dark` read from tokens.css; `metadata.manifest` is undefined;
  `readdirSync("app")` lists `icon.svg` and `apple-icon.png` and no
  `manifest.{json,webmanifest,ts,js}`; no `public/` manifest.
`tests/design-gates.test.ts` `the_color_scheme_follows_the_system_preference`:
`fraunces.variable` and `figtree.variable` replace `geist.variable` and
`newsreader.variable`; the rest unchanged (T03 owns it, D23).
Manual check during implementation (not task evidence): open `app/icon.svg` and the
PNG in Chrome to confirm the glyph is centred and legible.

## Phase concepts-01-fonts

Edit the font link and the `:root` font variables of
`docs/design/concepts/01/concept-01.html` … `concept-09.html` (Decision 8).
`tests/design-gates.test.ts` `the_01_concepts_use_the_new_font_variables` (DSN-005):
for each manifest entry of `docs/design/concepts/01/` (nine), parse the HTML with
JSDOM (no scripts) and its `<style>` text with `parseCss`: a stylesheet link or
`@import` loads Fraunces and Figtree from Google Fonts; no link, `@import` or
declaration mentions Geist or Newsreader; `--font-fraunces` and `--font-figtree` are
declared; `--font-geist`, `--font-newsreader`, `--font-display` and `--font-body` are
not declared; and `checkConcepts` for the folder still passes (the gates).
`every_concept_meets_the_design_gates` stays green unchanged.

## Phase feature-css-tokens

Value edits of Decision 9 in `app/assistant/assistant.css`, `app/progress/body.css`,
`app/progress/progress.css` and `app/nutrition/nutrition.css`. `tests/design-system.test.ts`
`feature_css_uses_only_defined_tokens` (DSN-003): build the defined set (Decision
9), assert it contains none of `--status-error`, `--text`, `--surface`, `--border`;
for every `app/**/*.css` (via `readdirSync("app", { recursive: true })` and
`readCss`), every `var()` name is defined and, outside tokens.css, `colors()` is
empty; a fixture with `var(--status-error)`, `var(--border, #b5b5b5)` and
`rgba(0, 0, 0, 0.5)` makes the same checker report both names and both colours.
