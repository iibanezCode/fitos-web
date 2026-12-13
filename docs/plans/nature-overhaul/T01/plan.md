# Plan T01 (fitos-web): one shared helper for the eighteen style and markup tests

Case: SYS-010 (requirement SYS-R04, modified). Decision D06 of the proposal: the
eighteen style and markup tests move to one rule-parsing helper before any CSS is
reformatted. This task changes tests only: no file under `app/`, no behaviour, no
visual change, no contract, no persisted data (`changes_data: false` in every
phase). Existing test names stay unchanged (they are pinned by verification
points of earlier releases); no linked test is parametrized or split. The only new
test is `tests/style-helper.test.ts` :: `the_helper_reads_minified_and_expanded_css_alike`.

## Audit (base 73f9925; the integration base is now d133014, which only changes `contracts.lock`, so the audit still holds)

- Baseline: `npx vitest run` passes 468 tests in 69 files on Node 24.
- Files under `tests/` that read app CSS, TS or TSX as text (`readFileSync` plus
  `toContain`/`toMatch`/`split`/`matchAll`): exactly eighteen, matching the
  inventory list. `rtn` in the inventory is `tests/rtn.test.tsx` (`rtn.test.ts`
  reads nothing); `nav` is two files (`nav.test.ts`, `nav.test.tsx`). Count: 18,
  no correction needed.
  - CSS read as text: `nav.test.ts` (shell.css), `nav.test.tsx` (shell, training,
    account, body, routines, sessions, history, nutrition, hoy, assistant,
    progress, community CSS), `shell.test.tsx`, `ai-assistant.test.tsx`
    (shell.css), `tokens.test.ts` and `design-gates.test.ts` (tokens.css),
    `bdy` (body.css), `car` and `ses` (sessions.css), `com` (community.css),
    `exc` and `rtn` (exercises.css, routines.css), `rtn-lifecycle` (routines.css,
    plus tokens.css + routines.css injected into a `<style>` for a computed-colour
    check), `his` (history.css), `trp` (training, body, progress CSS), `tgt-target`,
    `rec-recipes` and `off` (nutrition.css; `off` also account.css).
  - TS/TSX read as text: `nav.test.ts` (`app/hoy/Hoy.tsx`), `design-gates`
    (`app/layout.tsx`), `rtn` (`app/routines/RoutineEditor.tsx`), `tgt-target`
    (`app/nutrition/Objetivo.tsx`), `trp` (`LineChart.tsx`, `BarChart.tsx`,
    `CardioProgress.tsx`), `off` (`scan.ts`, `ScanSheet.tsx`, `OffSearch.tsx`).
  - Five of these files (`design-gates`, `car`, `com`, `exc`, `off`) also read the
    accepted concept HTML documents under `docs/design/concepts/` and forbid colour
    literals with a regex over the whole document; `design-gates` also pins
    `.logger .bottom { display: none; }` as text inside the logger concept.
  - The other `readFileSync` users (`ai-api`, `nutrition-api`, `progress-api`,
    `routines-api`, `runtime`, the contract checks in `car`, `com`, `his`, `off`,
    `trp`, and manifest JSON reads) read contracts, `contracts.lock`, `.nvmrc` or
    JSON; they are not style or markup tests and stay as they are.
- App CSS mixes styles: `tokens.css` one declaration per line; most feature CSS one
  rule per line with `; ` separators; `nutrition.css`, `body.css`, `training.css`
  minified (`a{b:c}`), with `@media(max-width:767px)` and
  `@media (max-width: 767px)` both present. The current regexes depend on that
  spacing, which is what blocks the later reformatting (D06).
- Parser: `postcss` 8.5.23 is already in the tree at `node_modules/postcss`
  (Next 16.4.6 depends on exactly `postcss: 8.5.23`; it ships its own types).
  `typescript` ~5.9.3 is already a declared dev dependency and provides the TS/TSX
  parser (`ts.createSourceFile`). `postcss-value-parser` only exists inside
  `next/dist/compiled`, so values are normalized by a small scanner in the helper.

## Decisions

1. Parser choice: postcss for CSS, the TypeScript compiler API for TS/TSX. No new
   package enters the tree. `postcss` is declared in `devDependencies` at exactly
   `8.5.23` (the version Next already pins and the lockfile already resolves) so
   the helper does not rely on npm hoisting a transitive dependency; the lockfile
   change is limited to the root package entry. If `npm install` cannot record it
   without fetching, the declaration is dropped and the import relies on the
   hoisted copy, recorded as a finding.
2. Canonical forms (the helper normalizes both the parsed CSS and the selector,
   at-rule and value strings that tests pass in, so tests write canonical text):
   - values: comments removed, whitespace collapsed to one space, no space after
     `(` or before `)`, `, ` after every comma, a leading zero on bare decimals
     (`.75rem` becomes `0.75rem`), quoted strings untouched, `!important` kept
     as a flag and removed from the value;
   - selectors: the list is split on top-level commas; whitespace collapsed;
     `>`, `+`, `~` combinators outside brackets and parentheses get one space on
     each side; inside parentheses `, ` after commas and no inner padding;
     attribute brackets untouched;
   - at-rules: `@name params` with whitespace collapsed, no padding inside
     parentheses, `: ` after a feature name and `, ` after commas
     (`@media(max-width:767px)` and `@media (max-width: 767px)` both read
     `@media (max-width: 767px)`).
3. A converted assertion pins the same selector, context, property and value that
   the regex matched at the base, read from the CSS at the base. Where a regex left
   the context open (`\.x \{` anywhere in the file) the conversion searches every
   context (`media` omitted); where it named a media block the conversion names
   it. Order inside a rule (`[^}]*a[^}]*b`) is dropped: both declarations must be in
   the same rule. A text check of a whole rule (`'.a { b: c; }'` or `\.a\{b:c\}`)
   becomes an exact match on that rule's selector list and its full declaration
   set. A regex that matched a value prefix uses the full current value.
4. Width checks keep the reading, property set, places and limits of each
   original regex. Product owner's answer to the verifier's question Q1
   (2026-12-13): keep the media-query restriction in T01; the helper applies the
   same width limits to media queries too, so no assertion is weakened, and a
   later task that needs a min-width query there relaxes the test on purpose in
   its own plan.
   - Reading: `lengths(names, where)` returns the leading length of a value, as
     the regexes read it (`prop:\s*<digits><unit>` right after the colon): the
     value must start with a number followed by a unit, so `width: min(100%, 480px)`
     (nutrition.css, `.nutrition-dialog`) and `width: auto` give no length, exactly
     as today. A decimal (`1.5px`, `0.5px` after canonicalization) is read as its
     number, which is at least as strict as the integer-only regexes.
   - Places: `declarations` (declarations whose property is in the set) and
     `media` (features `(name: value)` of the canonical at-rule preludes whose name
     is in the set). A check reads media features when its regex could match them
     at the base (a `(` before the name was allowed and the text after the unit
     was not excluded) and declarations only otherwise.
   - Per test (property set; places; units; limit):
     - `bdy` `(?<!max-|min-)width:\s*(\d+)px` and `rec` `(?<!max-|min-)width:(\d+)px`:
       `width` and every `*-width` except `min-width` and `max-width` (the
       lookbehind allows `border-width`, `outline-width`); declarations and media;
       px; at most 390.
     - `com` `(?<!max-)(?<![\w-])width:\s*(\d+)px`: `width`; declarations and
       media; px; at most 390. `com` `(?<![\w-])min-width:\s*(\d+)px(?!\))`:
       `min-width`; declarations only (the `(?!\))` excludes features); px; at most
       390.
     - `off` `(^|[^-])width:\s*\d{3,}px`: `width`; declarations and media; px;
       below 100.
     - `ses` `[^-]width\s*:\s*\d+px` inside the `}`-chunks of the session rules:
       `width`; the declarations of the matching rules and the features of their
       enclosing at-rules; px; none at all.
     - `his` `(^|[;{\s])(width|min-width):\s*\d+(px|rem)`: `width`, `min-width`;
       declarations only (the class excludes `(`); px or rem; none at all.
     - `car` `(^|[;{\s])(min-|max-)?width:\s*\d+(px|rem|em)` over the `.cardio-`
       lines: `width`, `min-width`, `max-width`; declarations of the rules that
       use `.cardio-` only; px, rem or em; none at all.
     - `nav` history.css `(?<!-)(min-)?width:\s*\d+px`: `width`, `min-width`;
       declarations and media; px; none at all (so no `(min-width: Npx)` query in
       history.css, as today).
     - `trp` `(?<![-\w])(?:min-)?width:\s*(?:[4-9]\d{2}|\d{4,})px` over training,
       body and progress CSS: `width`, `min-width`; declarations and media; px;
       below 400 (so no `(min-width: N)` query of 400px or more, as today).
5. Colour checks keep their kinds: `hex` (`#` plus 3 to 8 hex digits at a word
   boundary), `rgb` (`rgb(`/`rgba(`) and `hsl` (`hsl(`/`hsla(`). A test that forbade
   only hex keeps forbidding only hex (`body.css`, `nutrition.css` and
   `assistant.css` contain `rgba(`/`rgb(` today). The 6-digit form in `off`
   (`{3,6}`) becomes the common 3 to 8 digits, which is at least as strict.
6. The accepted concept HTML documents are not app CSS or TSX, but their colour
   prohibitions move to the helper's colour scanner (`colorLiterals(html, ...)`)
   so no test regex reads style text; the scan still covers the whole document as
   before. The `.logger .bottom` rule in the logger concept is read by parsing the
   concept's `<style>` elements with the helper. The other concept checks (copy,
   `lang`, token and scale links, JSDOM queries) are unchanged.
7. `rtn-lifecycle` injects tokens.css and routines.css into the document to read
   computed colours; it now calls the helper's `injectStyles(...)`, which returns
   the `<style>` element, so no test reads app CSS through `readFileSync`.
8. The SYS-010 test also guards the rule for the future. It walks `tests/`
   recursively and parses every `.ts`/`.tsx` file except the helper itself with
   `readSource`, and fails listing file and line for any of:
   - an app path that is not a direct argument of `readCss`, `readSource` or
     `injectStyles`. An app path is a string literal, no-substitution template or
     template head whose text starts with `app/` or `./app/`, a `+` chain whose
     leftmost operand is one, or a literal `app` or `./app` passed to any call
     whose callee ends in `join` or `resolve` (`path.join('app', ...)`). It is
     also any string literal or template part (head, middle or tail) that
     - starts with `../app/` outside a module-specifier position, which covers
       `new URL('../app/shell/shell.css', import.meta.url)` and
       `resolve(__dirname, '../app/shell/shell.css')`; module-specifier positions
       are import and export declarations, `import()`, and the first argument of
       `vi.mock`, `vi.doMock`, `vi.importActual` and `vi.importMock`, which resolve
       modules and do not read text; or
     - starts with `/app/` and ends in `.css`, `.ts`, `.tsx` or `.js`, which covers
       `process.cwd() + '/app/shell/shell.css'` and
       `` `${process.cwd()}/app/shell/shell.css` ``.
     At the base this adds no false positive: route literals such as `/app/hoy`
     (38 files) have no extension, and the concept checks' links
     `../../../../app/design/tokens.css` start with neither prefix.
     `readdirSync('app')` in `com` lists names only and is not a path join, so it
     stays allowed. With these forms the guard rejects the common ways to read app
     text (`readFileSync`, `readFile`, `fs.promises`, `createReadStream`,
     namespaced calls, path tables, `.map(file => readFileSync(file))`, `new URL`,
     `__dirname` and `process.cwd()` joins), because the path literal is rejected
     wherever it is not handed to the helper. It is a static check over literals,
     not a proof: a path assembled from non-literal parts is outside it;
   - an import specifier with a `?raw`, `?inline` or `?url` query, or a call to
     `import.meta.glob`.
   There is no exemption for any test file: `tests/style-helper.test.ts` is
   under the guard like the others and gets app CSS only from the helper
   (`appCssFiles()`, below). The eighteen files must import `./style-helper` (a superset check, so later
   tasks add style tests that import the helper without editing a closed list).
   The two indirect patterns at the base are restructured: the `nav.test.tsx`
   per-file table becomes pairs of `readCss('app/...')` and selectors (the
   stylesheet keeps its path for the failure message), and `trp` passes its three
   paths to one `readCss(...)` call.
9. D23 is out of scope here: T03 removes the automatic dark block of tokens.css and
   changes the design-gates assertion; this task migrates the assertion as it is.

## Helper API (`tests/style-helper.ts`)

CSS:
- `parseCss(text)` and `readCss(...paths)` (files parsed and concatenated in
  order) return a `Stylesheet`:
  - `rules(selector, where?)` returns the declaration maps (`{prop: value}`,
    later declarations of a rule win) of the rules that match; `where.media`:
    omitted = any context, `null` = top level only, a string = enclosed by that
    at-rule (canonicalized, `@media` may be omitted); `where.match`: `includes`
    (default: the rule's selector list contains every selector given),
    `exact` (same selector list), `mentions` (some selector of the rule contains
    the given text, e.g. `.profile-entry`);
  - `blocks(atRule)` returns one `Stylesheet` per occurrence of that at-rule
    (for the tests that look inside one `@media` block);
  - `atRules` (canonical preludes, e.g. `@media (max-width: 767px)`),
    `declarations` (prop, value, important, selectors, media), `uses(text)`
    (some selector contains it), `tokens()` (custom properties referenced through
    `var()`), `colors(...kinds)` (colour literals in declaration values),
    `lengths(names, where?)` (decision 4: the leading length of each matching
    declaration value and media feature, with `place: 'declaration' | 'media'`,
    the selectors or at-rule, `number` and `unit`; `where.places` limits the
    places), `source` (the paths read, for failure messages).
- `tokens(value)`, `colorLiterals(text, ...kinds)`, `normalizeValue`,
  `normalizeSelector`, `normalizeAtRule`.
- `injectStyles(...paths)` appends a `<style>` with those files and returns it.
- `appCssFiles()` returns `{path, text}` for every `app/**/*.css` file, sorted by
  path (the helper walks `app/`); it exists for part 2 of the SYS-010 test,
  which rewrites the raw text and parses it back with `parseCss`.

TS/TSX:
- `readSource(path)` and `parseSource(text, fileName)` return a `Source` with
  `imports` (static, side-effect, re-export and dynamic import specifiers),
  `elements` (JSX tag and attributes: `flag`, `string` with its value,
  `template` with its static parts, or `expression`; each attribute lists the
  dotted names it references and the static class words), `identifiers`,
  `strings` (string, template and JSX text), `comments`, `calls` (dotted callee
  and static string arguments), `tokens` and `colors(...kinds)`.
- `tokens` lists the text of every token of the file: identifiers and keywords,
  including JSX tag names, attribute names and property names; the text of
  string, template and regular-expression literals; JSX text; comments; module
  specifiers. `mentions(text)` is a case-insensitive substring match over every
  token, as the original `/comunidad|community/i` and `/canvas/i` were over the
  whole source (so `CommunityCard`, `OffscreenCanvas` or `HTMLCanvasElement`
  match). A match that would only span two tokens is not kept (it was not the
  intent of either regex).
- An attribute's `words` are the word runs (`[A-Za-z0-9_]` sequences, the `\b`
  boundaries of the originals) of every token inside its value: static template
  parts, plus literals and names inside `${}` substitutions. The layout check
  forbids `light` and `dark` among the words of the `html` `className`
  template, so a `'dark'` literal or a `dark` name inside a substitution still
  fails it.

## Phase style-helper

Files: `tests/style-helper.ts`, `tests/style-helper.test.ts`, `package.json`,
`package-lock.json`.

- Write the helper above. It is the only place that reads app CSS, TS or TSX text
  and the only place with patterns over it (colour, length, token and whitespace
  scanners over parsed values).
- `the_helper_reads_minified_and_expanded_css_alike` (SYS-010):
  1. a fixture stylesheet written once minified and once with one declaration
     per line (top-level rules, selector lists, `>` and `:is(a,b)` selectors,
     `@media` with and without spaces, nested `@media` inside a block, `var()`
     tokens, comma values such as `minmax(0,1fr)`, a quoted
     `grid-template-areas`, `.5` decimals, `!important`, comments) gives the same
     rules, contexts, declarations, at-rules, token references and colours; spot
     checks pin a few canonical values;
  2. every `app/**/*.css` file at the tested commit, taken from
     `appCssFiles()` (so the test file reads no app file itself and needs no
     guard exemption), is rewritten twice by a
     transform written in the test, independent of the helper's normalizers
     (character-level and quote-aware, applied through postcss nodes):
     - tight: no whitespace between nodes; inside selectors no space after
       commas, around top-level `>`, `+`, `~` combinators or inside parentheses;
       inside values no space after commas or inside parentheses and leading
       zeros removed (`0.75rem` to `.75rem`); at-rules as `@media(max-width:767px)`
       (no space after the name, inside parentheses or after a feature colon);
     - loose: one declaration per line with two-space indentation, each selector of
       a list on its own line, one space around top-level combinators and after
       commas in selectors and values, one space inside parentheses
       (`minmax( 0, 1fr )`, `:is( button, a )`), leading zeros added, at-rules as
       `@media (max-width: 767px)` with `: ` after the feature name.
     Values never get spaces added or removed around `+`, `-`, `*` or `/`, so
     `calc()` keeps its meaning. For each file the tight and loose texts differ
     from each other, and both parse through the helper to the same rules,
     contexts, declarations, at-rules, token references, colours and lengths as
     the original file. This exercises exactly the spacing that differs today
     between the app files (`@media(max-width:767px)` against
     `@media (max-width: 767px)`, `minmax(0,1fr)`, `:is(button,a)`, `>`,
     `.75rem`);
  3. a TSX sample written compact and expanded gives the same imports, elements,
     attributes and strings;
  4. the guard of decision 8; a small inline sample (parsed with `parseSource`,
     never read from disk) shows the guard reports a path table read through a
     variable, a `.map(readFileSync)`, `new URL('../app/x.css', import.meta.url)`
     and `` `${process.cwd()}/app/x.css` ``, and accepts `import ... from
     '../app/x'`, `vi.mock('../app/x')`, the route `/app/hoy` and a concept link
     `../../../../app/design/tokens.css` (so the guard itself is tested, not only
     its result on the suite). The sample is one source string per case that
     begins with code (`readFileSync(...`), so the sample literals in the test
     file never start with an app prefix and the test passes its own guard.
- `package.json`: `devDependencies.postcss: "8.5.23"`; `package-lock.json` updated
  by `npm install --save-dev --save-exact postcss@8.5.23` (no new package).

## Phase migrate-shell-tokens

Files: `nav.test.ts`, `nav.test.tsx`, `shell.test.tsx`, `ai-assistant.test.tsx`,
`tokens.test.ts`, `design-gates.test.ts`. Test names unchanged.

- `nav.test.ts` `hoy_carries_no_social_card`: `readSource('app/hoy/Hoy.tsx')`
  `mentions('comunidad')` and `mentions('community')` are false (case-insensitive
  substring over every token, see the helper API). `the_top_bar_fits_at_every_width`:
  shell.css rules `.top-bar-actions a` (width and height 44px),
  `.back-link` (min-height and min-width 44px),
  `.top-bar-actions .assistant-entry` (min-width 44px, height 44px), `.entry-label`
  inside `(max-width: 479px)` declares `clip-path`; no rule mentioning
  `.entry-label` has `display: none`; no declaration `overflow-x: scroll`.
  `the_manifest_of_the_07_concepts_is_consistent` reads JSON only: unchanged.
- `nav.test.tsx`: `the_profile_lives_in_the_top_bar_only` (no rule mentioning
  `.profile-entry` or `.top-bar > span` has `display: none`);
  `the_cardio_screen_keeps_one_back_link_while_focused` (exact rule
  `.focused-top-bar.has-back > :not(.back-link), .focused-top-bar.has-back .top-bar-actions`
  with `{display: none}`); `cerrar_sesi_n_is_a_styled_secondary_button`
  (`.logout-button` has min-height 44px, `border: 1px solid var(--border-strong)`,
  `font: inherit`); `the_interactive_controls_reach_44_px` (the per-file selector
  table keeps its entries; a rule whose selector list includes the listed
  selectors has `min-height: 44px`, and for text links `padding-inline:
  var(--space-md)`; `.routines button, .routines a`, `.community-button`,
  `.account-menu a` reach 44px; exact rule
  `.account .account-attribution-links a` with
  `{display: inline-flex, align-items: center, min-height: 44px}`; no px
  `width`/`min-width` in history.css, declarations and media features, per
  decision 4); the per-file table becomes `[readCss('app/...'), selectors]`
  pairs (decision 8); `the_date_of_hoy_reads_in_spanish` (no
  `text-transform: capitalize` in hoy.css).
- `shell.test.tsx` `a_bottom_bar_shows_the_three_tabs_below_768`: shell.css has
  media queries with `(min-width: TABLET_WIDTH px)`, `(max-width: DESKTOP_WIDTH-1 px)`,
  `(min-width: DESKTOP_WIDTH px)` and `(min-height: MIN_RAIL_HEIGHT px)`, read from
  the canonical at-rules, the constants still imported from `breakpoints`.
- `ai-assistant.test.tsx` `the_top_bar_stays_visible_from_390_to_1280_px`:
  at-rules with `(min-width: 768px)` and `(min-width: 1024px)`; no exact rule
  `.top-bar {visibility: hidden}`; exact rule `.focused-top-bar:not(.has-back)`
  `{display: none}`; the exact `.focused-top-bar.has-back ...` rule as in nav; no
  rule mentioning `.profile-entry` or `.assistant-entry` has `display: none`.
- `tokens.test.ts`: `theme()` reads the top-level exact `:root` and `.dark`
  rules and keeps the custom properties whose value is one 6-digit hex literal;
  the role list, luminance maths and documented ratios are unchanged (the
  luminance function works on the hex value, not on CSS text).
- `design-gates.test.ts`: `checkConcepts` forbids hex through
  `colorLiterals(html, 'hex')`; the logger concept parses its `<style>` elements
  and requires the exact rule `.logger .bottom {display: none}`; the assistant,
  manifest and copy checks are unchanged. `the_color_scheme_follows_the_system_preference`:
  the `html` element of `app/layout.tsx` has a template `className` referencing
  `geist.variable` and `newsreader.variable`, and none of its `words` (static
  parts plus every literal and name inside `${}`) is `light` or `dark`; tokens.css has `:root:not(.light)` inside
  `@media (prefers-color-scheme: dark)` and top-level exact `.dark` and `.light`
  rules.

## Phase migrate-training

Files: `bdy`, `car`, `exc`, `rtn`, `rtn-lifecycle`, `ses`, `his`, `trp` tests.
Test names unchanged.

- `bdy` `cuerpo_works_at_three_widths`: inside `(max-width: 767px)`,
  `.body-data thead {display: none}` and `.body-data :is(table, tbody, tr, td)
  {display: block}`; no `overflow-x` declaration, no `white-space: nowrap`; no hex;
  every px length read per decision 4 (`width` and `*-width` except min/max,
  declarations and media) is at most 390.
- `car`: `the_cardio_screens_work_at_three_widths` (rules mentioning `.cardio-`:
  more than 20; no hex or rgb in their values; no px/rem/em leading length in their
  `width`, `min-width` or `max-width` declarations; some has `min-height: 44px`; they reference tokens; sessions.css has
  `(min-width: 768px)`); `the_cardio_logger_keeps_clear_of_its_bar_and_notices`
  (no selector uses `.session-finish button`; `.session-finish .session-finish-primary`
  references `--action-primary`; `.cardio-clock` has `line-height: 1.2` and
  `overflow-wrap: anywhere`; exact `.session-finish {display: grid,
  grid-template-columns: 1fr 1fr}` inside `(max-width: 600px)`);
  `the_cardio_screens_have_accepted_concepts` (concept colour checks through
  `colorLiterals`).
- `exc` `the_exercise_screens_declare_the_three_width_layout`: exercises.css +
  routines.css have `(min-width: 768px)` and `(min-width: 1280px)`;
  `.exercise-sheet` inside `(max-width: 767px)` has `max-height: 100dvh`; some value
  uses `env(safe-area-inset-bottom)`; exercises.css has no hex or rgb.
  `the_exercise_concepts_meet_the_design_gates` and
  `the_free_session_concepts_meet_the_design_gates`: concept colour checks through
  `colorLiterals`.
- `rtn` `the_cardio_routine_screens_work_at_three_widths`: the at-rules are
  checked per file as today: routines.css has `@media (min-width: 768px)`;
  exercises.css has `@media (min-width: 1280px)` and `@media (min-width: 768px)`;
  exercises.css and routines.css, each on its own, without hex, rgb or hsl; `.exercise-picker`
  `height: 100dvh`; inside `(max-width: 767px)` `.exercise-picker` has
  `overscroll-behavior: contain` and `.exercise-sheet` `max-height: 100dvh`;
  `.routine-editor {max-width: 48rem}` exact; `env(safe-area-inset-bottom)` and
  `overflow-wrap: anywhere` used; `.routine-kind` used;
  `RoutineEditor.tsx` has an element with `inputMode="decimal"`.
  `the_cardio_picker_offers_the_create_action_at_small_widths`:
  `.routines button, .routines a` has min-height 44px; a `.exercise-picker
  .picker-create` rule exists.
- `rtn-lifecycle`: `the_delete_confirm_button_text_is_legible_in_both_themes`
  uses `injectStyles('app/design/tokens.css','app/routines/routines.css')`;
  `the_lifecycle_actions_keep_their_spacing_and_style`:
  `.routines .routine-detail-header` `margin-bottom: 1rem`,
  `.routines .routine-detail-actions` `margin-block: 1rem`,
  `.routines .routine-detail-header .routine-badge` declares `margin-inline-end`.
- `ses`: `the_free_session_screens_follow_the_shell_patterns` (no hex or rgb in
  sessions.css; in rules mentioning `session-hero`, `session-save-routine`,
  `session-free`, `session-repeated` or `session-header-name` no px `width`
  leading length, in their declarations or the features of their enclosing
  at-rules, per decision 4);
  `the_free_session_layout_keeps_controls_clear_at_small_widths` (no selector uses
  `.session-finish button`; exact top-level `.session-set .session-set-done
  {justify-items: center}` and `.session-set .session-set-done input {align-self:
  center}`; `.session-finish .session-finish-primary` references
  `--action-primary`; `.session-finish` has `position: sticky` and its `padding`
  starts `12px 0` (full current value); `.session-set` has
  `grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr) auto`;
  `.session-set input:not([type=checkbox])` `width: 100%`; no exact
  `.session-set {grid-template-columns: 1fr 1fr}`; inside `(max-width: 600px)`:
  exact `.session-set {gap: 8px}`, `.session-set label` `font-size: 0.75rem`, exact
  `.session-finish {display: grid, grid-template-columns: 1fr 1fr}`).
- `his` `the_cardio_history_screens_work_at_three_widths`: selectors use
  `.history-kind`, `.history-figures`, `.history-stats`; no hex, no rgb; no px/rem
  leading length in `width` or `min-width` declarations (decision 4); `min-height: 44px` and `overflow-wrap: anywhere`
  declared; `@media (max-width: 767px)` present; tokens referenced.
- `trp`: `entreno_in_progreso_works_at_three_widths` (`.bar-chart`
  `grid-template-columns: max-content minmax(0, 1fr)`; `.bar-chart-axis-size`
  `height: 0`, `visibility: hidden`; across training, body and progress CSS, read
  with one `readCss(...)` of the three paths, no px `width`/`min-width` leading
  length of 400 or more in declarations or media features (decision 4); `.body-chart` `width: 100%`, `height: auto`;
  `(max-width: 767px)` present; `.body-data thead {display: none}`;
  `.training-records` `grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr))`
  and an exact `.training-records {grid-template-columns: 1fr}`;
  `.training-select select` min-height 44px, max-width 100%;
  `.training-card :is(button, a)` min-height 44px; `.training-records li`
  `overflow-wrap: anywhere`; no hex; `LineChart.tsx` references `ChartAxis`, has no
  `text` element and imports `./training.css`; `BarChart.tsx` references
  `ChartAxis`, has a `viewBox` attribute and no `width` attribute with a static px
  value of three or more digits); `the_cardio_block_works_at_three_widths`
  (`.bar-chart-axis-size` display block, height 0, overflow hidden, visibility
  hidden; `.bar-chart-axis` `font-size: 0.75rem`, `white-space: nowrap`;
  `.bar-chart` columns and `grid-template-areas: "axis plot" ". dates"`; the body
  and training checks as above; `CardioProgress.tsx` has no `style` attribute and
  no hex in its strings or comments); `chart_axis_gutter_contract_is_pinned`
  (`rule()` becomes the declarations of the exact selector, same declarations).

## Phase migrate-nutrition-community

Files: `com`, `off`, `tgt-target`, `rec-recipes` tests. Test names unchanged.

- `com`: `the_block_sheet_explains_its_consequences` and
  `the_report_sheet_collects_a_reason_and_confirms_generically`
  (`.community-sheet h3` `overflow-wrap: anywhere`);
  `a_friend_row_keeps_its_handle_and_avatar` (`.community-friend .community-handle`
  white-space nowrap and overflow-wrap normal; two per-rule checks on
  `.community-friend .community-avatar`, as the two regexes were: one rule with
  `flex: none` and `width: 40px` (community.css:67) and one rule with
  `display: flex`, `align-items: center`, `justify-content: center`
  (community.css:74); the full base selector
  `.community-screen .community-friend .community-more` (community.css:69, the
  regex matched `.community-friend .community-more` as its tail) with
  `min-width: 44px` and `min-height: 44px`);
  `comunidad_works_at_every_width_and_theme` (no hex, rgb or hsl;
  `(min-width: 768px)`; `.community-screen button` min-height 44px; for button,
  input, select, textarea and a, a rule mentioning `<el>:focus-visible` declares
  `outline`; px `width` at most 390 (declarations and media) and px `min-width`
  declarations at most 390 (decision 4);
  `.community-public main` min-width 0; a `.community-sheet::backdrop` rule;
  `.community-sheet` inside `(max-width: 767px)` `position: fixed`,
  `inset: auto 0 0 0`; `.community-sheet` max-height 90dvh, overflow-y auto;
  `.community-screen .community-list li.community-friend` display grid;
  `.community-friend .community-handle` `word-break: keep-all`; no rule mentioning
  `.community-handle` has `overflow-wrap: anywhere`; `.community-list
  .community-handle` min-width 0, nowrap, overflow hidden, ellipsis; exact
  `.community-list li > div {overflow-wrap: anywhere}`; the request column
  `flex: 1 1 12rem`, `min-width: min(12rem, 100%)`; `.community-list
  .community-date` nowrap); `comunidad_row_layout_contract_is_pinned` (`rule()`
  becomes the merged top-level declarations of the exact selector; the
  `.community-avatar` and `.community-friend .community-avatar` centring checks
  become property checks); `the_concept_files_are_complete` (colour checks through
  `colorLiterals`; the copy regex over concept text stays, it is not CSS or TSX).
- `off`: `only_the_digits_of_the_code_are_sent` (scan.ts, ScanSheet.tsx and
  OffSearch.tsx import only relative modules or `react*`, `mentions('canvas')`
  is false for each (case-insensitive substring over every token), and no call
  whose callee ends in `createElement` has the string `script` as its first
  argument);
  `the_search_screens_work_at_every_width_and_theme` (`rule()` becomes the rules
  whose selector list includes the selector: `.nutrition-dialog` max-height 90dvh
  and overflow-y auto, `.nutrition-attribution a` min-height 44px,
  `.nutrition-tabs` flex-wrap wrap; `overflow-wrap: anywhere` declared; the exact
  `.account .account-attribution-links a` rule; in each file no px `width` leading length of
  100 or more in declarations or media features (decision 4; `.nutrition-dialog`
  `width: min(100%, 480px)` has no leading length, as today) and no hex);
  `the_search_screens_have_an_accepted_concept` and
  `the_scan_screens_have_an_accepted_concept`: concept colour checks through
  `colorLiterals`.
- `tgt-target`: `objetivo_and_the_d_a_summary_work_at_three_widths` and
  `the_day_summary_is_one_line_on_mobile` (`.nutrition-summary` `position: sticky`,
  `top: 0`; inside `(min-width: 768px)` exact `.nutrition-summary-line button
  {display: none}`; the `(max-width: 767px)` block that uses
  `.nutrition-summary-title`: `.nutrition-summary .nutrition-summary-title`
  position absolute and declares `clip`, `.nutrition-summary-line` flex-wrap nowrap,
  `.nutrition-summary-line strong` min-width 0, overflow hidden, ellipsis, nowrap,
  `.nutrition-summary` max-height 60vh, overflow-y auto);
  `the_objetivo_route_loads_the_nutrition_styles` (Objetivo.tsx imports
  `./nutrition.css`; selectors use the three target selectors);
  `the_target_history_separates_values_and_dates` (exactly one
  `(max-width: 767px)` block uses `.nutrition-target-history`, it does not use
  `.nutrition-summary-title`, and `.nutrition-target-history li` has
  `flex-direction: column`, `gap: var(--space-xs)`).
- `rec-recipes` `recetas_and_its_editor_work_at_three_widths`:
  `@media (max-width: 767px)` present; exact `.nutrition-recipe-ingredients li` and
  `.nutrition-recipe-ingredient` with `{grid-template-columns: 1fr}`; every px
  leading length of `width` and `*-width` except min/max, in declarations and
  media features, at most 390 (decision 4; `width: min(100%, 480px)` has no
  leading length, as today).

## Task contribution (`verification_parts`)

SYS-010 links the new test only, as frozen in the proposal point. Its four parts
(fixture, every app CSS file, TSX sample, guard) show that the helper reads both
forms alike and that the eighteen files assert through it.

## Impact and regression

No product change. The full web suite must pass with the same 468 tests plus the
new one (469), and `npm run typecheck` must pass (tests are in the tsconfig
include). Each migrated test is run against the base CSS; a conversion that would
fail at the base indicates a wrong reading of the regex and is fixed in the test,
never in `app/`. Each migrated test is also checked once against a locally
reformatted copy of its CSS (one declaration per line) during implementation, not
committed. If any regex turns out to pin something the parsed form cannot express,
it is recorded as a finding before changing its strength.
