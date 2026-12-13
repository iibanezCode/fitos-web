# Plan T06 (fitos-web): shell with floating navigation, logo, single title and Cerrar sesión in Ajustes

Proposal `nature-overhaul` (frozen), base `684892a` (develop with web T01–T05 integrated). Cases:
NAV-047 and NAV-048 (NAV-R01), NAV-035 (NAV-R08, modified), DSN-019 (DSN-R08) and DSN-024
(DSN-R10, manual; this task adds its automated contribution). Sources: DESIGN.md v3.0 («Identity and
Metadata», «Layout» — *Shell at every size*, *Desktop*, *Tablet*, *Mobile*, *Shell invariants*,
*Breakpoints* —, «Depth system», «Motion», «Layers, sizes and icons», «Component layer»,
«Application shell», «Buttons», «Badges, chips, and status», «Feedback», «Page structure»),
decisions D08, D17, D20 and D22, the information architecture doc in fitos-docs (`546ea92`: four
controls in the top bar, no Herramientas, the avatar opens Ajustes), INVENTARIO.md §6 (shell row)
and §7, `detalle-1-shell-auth-cuenta.md` §1, mockup 01 v2 (shell at 390 and 1280 px) and the
T04/T05 plans (component rules, the consistency lock and its exceptions list).

Revision 2 (after the independent review of operation 11ef83f3200548e3): the product owner's
answers of 2026-12-13 are recorded in decisions 2, 9 and 11 (Q1 raised top-bar controls, Q2 Avatar
fills with `text-primary` initials, Q3 the account.css edits; Q4 `/` keeps its `h1`, see the audit);
the phase dependencies, NAV-018's title check, the bell count as a `Badge`, the dismissible
Tooltip, the bottom-bar padding rule, the account alert rule and the exception count were fixed.

No persisted data, contract or backend change (`changes_data: false` in every phase). No Recharts,
no Stitch. The running Docker stack is not touched. No prototype was built; only the code and the
tests were read.

## Audit (base 684892a)

- **Shell (`app/shell/`).** `Shell.tsx` composes `Sidebar`, `Rail`, `TopBar` inside `.shell-body`
  with `<main class="shell-content">`, and `BottomBar` (hidden in a focused flow). It also owns the
  logout: a direct `<button class="logout-button">Cerrar sesión</button>` and an always-mounted
  `<p role="alert">` after `{children}`, so Cerrar sesión sits at the foot of **every** screen
  (INVENTARIO §6, detalle-1 §1). `Sidebar` shows a text `div.wordmark` «FitOS», `Rail` a
  `div.wordmark` «F»; their links have the active item filled with `--action-primary`.
  `BottomBar` is a full-width strip (`surface-card`, `border-top`, no z-index, no safe area,
  active only by colour). `TopBar` renders the back link, a `<span>` with `titleForPath(pathname)`
  (the duplicated title, INVENTARIO §7) and the four controls: Asistente and Comunidad
  (`.assistant-entry`, label `.entry-label` visually hidden below 480 px), `Bell`
  (`community/Bell.tsx`, `.bell-entry` + `.bell-badge` on `--action-primary`) and the profile
  (`.profile-entry`, a lucide `CircleUser`). `app/shell/Logo.tsx` (T03) exports `Lockup` and `Mark`
  (role img, name «FitOS») and is used only by the error pages. `shell.css` is the 52-line file of
  the base, several declarations per line.
- **Consistency lock.** T06 owns two exceptions: `shell/Shell.tsx` (the logout `<button>`) and
  `shell/shell.css` (`.logout-button`, a class on a direct control; `.sidebar a[aria-current],
  .rail a[aria-current]` with `background: var(--action-primary)`, a button look on a link). The
  lock (T04) flags, outside `app/ui`, direct controls, any `.ui-*` selector, the control tokens,
  and a link drawn as a button (background `--action-primary` / `--surface-raised` or a
  `--shadow-raised*` shadow on a selector with an `a` type or a class used on a `Link`/`a`). A
  carved recipe on a link is allowed. Feature CSS cannot define custom properties (DSN-003: every
  `var()` is defined in `tokens.css`, `scale.css` or `ui.css`); `env()` is not a `var()`.
- **Ajustes.** `app/app/ajustes/page.tsx` (route tree, kept exception-free by T04) renders the `h1`,
  the member's name, the loading or error state with the ui `Button` «Volver a cargar ajustes» and
  `nav` «Secciones de ajustes» with `ul.account-menu` (four links with a `→`). The Ajustes layout
  wraps every Ajustes route in `div.account` (`account.css`, a T13 exception). Two `account.css`
  rules reach the shared layer: `.account button` (0,1,1) beats `.ui-button--secondary` (0,1,0), so
  any ui `Button` inside Ajustes is painted as a primary button; and `.account a` (same specificity
  as `.account-menu a`, later in the file) makes the menu rows `inline-flex` links of their text's
  width in `action-text` (INVENTARIO §7, «Confirmado»).
- **Titles.** Each tab root and top-bar screen renders its own `h1` (Hoy, Entreno, Nutrición,
  Progreso and Asistente in their `page.tsx`, Comunidad in `Comunidad.tsx`, Ajustes in its page);
  the top bar repeats it. Hoy repeats «Hoy» as the `h2` of its timeline card
  (`<section class="hoy-timeline" aria-label="Sesiones de hoy"><h2>Hoy</h2>`).
- **Text wordmarks outside the shell.** `auth/AuthFrame.tsx` (login, registro, the recovery and
  verification screens and onboarding) has `<header class="auth-brand">FitOS</header>`;
  `community/PublicProfile.tsx` has `<strong>FitOS</strong>` in its public header. `/`
  (`app/page.tsx`) is the API status landing whose `h1` reads «FitOS»: it is that page's title,
  not a brand header, and stays (D09 keeps `/` answering 200; no case covers it; confirmed by the
  product owner on 2026-12-13, answer to Q4).
- **What existing tests pin** (names unchanged; assertions kept unless listed under *Pinned
  assertions that change*):
  - Top bar, `nav.test.ts` `the_top_bar_fits_at_every_width`: shell.css rules `.top-bar-actions a`
    (`width`/`height` 44px), `.back-link` (`min-height`/`min-width` 44px), `.top-bar-actions
    .assistant-entry` (`min-width` 44px, `height` 44px), `.entry-label` clipped in `(max-width:
    479px)` and never `display: none`, no `overflow-x: scroll`; each control's `aria-label` is its
    name and its first `svg` has `width` ≥ 24. `nav.test.tsx` `the_profile_lives_in_the_top_bar_only`:
    one «Perfil y ajustes» link in the header to `/app/ajustes`, the same `svg` width check for the
    four controls, sidebar and rail with only the four tab links (by text), `.profile-entry` and
    `.top-bar > span` never `display: none`. `com.test.tsx`: the bell's text is exactly the count
    and `.bell-badge` exists only with a count; `TopBar` is mounted alone (no profile provider).
  - Focused flow: the exact rules `.focused-top-bar:not(.has-back)` and `.focused-top-bar.has-back >
    :not(.back-link), .focused-top-bar.has-back .top-bar-actions` with only `display: none`
    (`ai-assistant.test.tsx`, `nav.test.tsx` cardio test); `.top-bar` never `visibility: hidden`.
  - Navigation: tab links by text and href in the three navigations (`shell.test.tsx`,
    `nav.test.tsx`, `nav.test.ts`), `aria-current="page"` on the active tab, the media queries
    `(min-width: 768px)`, `(max-width: 1023px)`, `(min-width: 1024px)`, `(min-height: 600px)` in
    shell.css, the shell landmarks and `main.shell-content` (`error-pages`, `ui-catalog`), the
    header and navigations staying the same nodes across moves (`moving_between_screens_keeps_the_shell`).
  - `.segmented-control a` and `.shell-content [role=alert] a, .body-dialog a, .shell-content
    section > a` 44 px rules in shell.css; `.account a`, `.account-menu a` and `.account
    .account-attribution-links a` rules in account.css (`the_interactive_controls_reach_44_px`).
  - `titleForPath` values (`shell.test.tsx`, `ai-assistant.test.tsx`, `ui-catalog.test.tsx`,
    `nav.test.ts`), so it stays exported though the top bar no longer renders it.
  - `settings.test.tsx`: the Ajustes menu's four links by text (with `→` removed) and href; it mocks
    `next/navigation` with `usePathname` only.
  - Logout: `nav.test.tsx` `cerrar_sesi_n_is_a_styled_secondary_button`, `session.test.tsx`
    `logout_ends_session_and_navigates_to_login` and the logout step of `theme.test.tsx`
    `the_chosen_theme_is_painted_first` press Cerrar sesión inside the shell.
  - `ui-catalog.test.tsx`: every PascalCase export of `app/ui` has a row in its table and a
    specimen in both panels; the catalog has no member data.

## Decisions

1. **Cerrar sesión only at the end of Ajustes (D20, NAV-R08, NAV-035).** The logout logic moves
   out of `Shell.tsx` into a new client component `app/account/SignOut.tsx`, rendered by the Ajustes
   page after the `nav` «Secciones de ajustes», as the last control of the screen, in every state of
   the profile (loading, error, ready), so a member whose profile fails can still leave. It is a ui
   `Button variant="secondary"` «Cerrar sesión» (DESIGN.md «Shell at every size»: secondary, no
   confirmation); while the request runs it is `busy` (spinner, `aria-busy`, label kept, clicks
   ignored) instead of the old disabled «Cerrando sesión…» text. On success: `auth.logout()`,
   `clear()` of the profile and `router.replace("/login")` + `router.refresh()`, as before. On
   failure: an error `Callout` with `alert` and the `message(error)` text, and the button is usable
   again. No other screen, the shell included, carries a sign-out control.
2. **Shared buttons and callouts keep their look inside Ajustes (product owner, 2026-12-13,
   answer to Q3: T06 may make these account.css edits; the rest stays with T13).** In
   `account.css`, `.account button` and `.account button:disabled` become
   `.account button:not(.ui-button)` and `.account button:not(.ui-button):disabled`, so the account
   forms keep their buttons until T13 migrates them while Cerrar sesión and «Volver a cargar ajustes»
   show the secondary recipe of `ui.css`; and `.account [role="alert"]` (0,2,0, `color: danger`)
   becomes `.account [role="alert"]:not(.ui-callout)`, so the SignOut error `Callout` keeps the
   ui.css recipe (only its icon coloured) instead of being painted entirely in `danger`. Each
   rewritten rule is one declaration per line. No test reads those selectors. `account.css` stays a
   T13 exception (its inputs and remaining button rules); see *Impact* for what the narrowing
   implies.
3. **The Ajustes menu as a carved list (DESIGN.md «Depth system», «Tables and lists»).** The menu
   keeps its markup (`ul.account-menu`, the four links and their `→`, pinned by `settings.test.tsx`
   and the 44 px test): `.account-menu` loses the `border-strong` outline and gets `surface-card` +
   `--shadow-carved` (the carved list, like `ui-card--carved`), and a new rule
   `.account .account-menu a` (0,2,1, so it wins over `.account a`) makes each row a full-width
   `flex` row in `text-primary` with the arrow at the end. `.account-menu a` and `.account a` keep
   their selectors and 44 px declarations. The four Ajustes screens' forms stay T13's.
4. **Shell structure.** `Shell.tsx` keeps `UnreadCountProvider`, `FocusedFlowContext`, `.shell`
   (+ `focused`), `Sidebar`, `Rail`, `.shell-body` with `TopBar` and `main.shell-content`, and
   `BottomBar` unless focused; it loses the logout, `useProfile`, `useRouter` and the logout state.
5. **Sidebar (DESIGN.md «Desktop», «Application shell»).** The `Lockup` (role img named «FitOS», 184×64
   viewBox, drawn at 115 px wide as in mockup 01) replaces the text wordmark; it is not a link. The
   sidebar is flat on `bg-canvas-muted` with a 1 px inset line on its right edge
   (`box-shadow: inset -1px 0 0 var(--border-subtle)`); items are 44 px rows at `--text-label` with
   20 px icons, inactive in `text-secondary` with a `surface-muted` hover, the active one carved
   (`surface-card`, `--shadow-carved`, `text-primary`).
6. **Rail (DESIGN.md «Tablet»).** The `Mark` (64×64 viewBox, 40 px) replaces the «F»; items are
   44 px icon cells, the active one carved like the sidebar's. The label becomes the new ui
   `Tooltip` (decision 11) inside each link — the link keeps its `aria-label` and its text (pinned
   by text) — and the native `title` duplicate goes (`Rail` stops passing it and `TabLink` loses the
   `title` prop, used nowhere else). The rail sits on `--z-nav` so the tooltip paints above the
   content.
7. **Floating bottom bar (DESIGN.md «Mobile», NAV-R01, NAV-047).** `.bottom-bar` is a raised pill
   (`surface-raised`, `--shadow-raised`, `--radius-2xl`) on its own layer (`position: fixed`,
   `z-index: var(--z-nav)`), inset `calc(12px + env(safe-area-inset-left))` /
   `calc(12px + env(safe-area-inset-right))` from the sides and
   `calc(12px + env(safe-area-inset-bottom))` from the bottom, with `--space-xs` padding; each tab
   is a 56 px cell with a 20 px icon over its label at `--text-caption`, weight 600, inactive
   `text-secondary`, the active one carved (`surface-card`, `--shadow-carved`, `text-primary`,
   `--radius-xl`) with `aria-current="page"`. The bar is 64 px tall (56 + 2 × 4), so the
   **default** `.shell-content` rule (outside any media query) reserves `padding-bottom: calc(64px +
   12px + var(--space-lg) + env(safe-area-inset-bottom))` and the last content stays reachable above
   the bar; a focused flow (no bar) keeps `calc(var(--space-lg) + env(safe-area-inset-bottom))`.
   The bar also shows from 768 to 1023 px when the viewport is under 600 px tall (`shellMode(768,
   500)` is `bottom-bar`; the information architecture's «Mobile (< 768 px or shorter than 600
   px)»), so the padding is never put in a width-only query: only the rail and sidebar media
   queries hide the bar and reset the padding, as today. `viewport-fit=cover` is already declared
   (T03).
8. **Top bar without a title (NAV-R01, NAV-048, DESIGN.md «No duplicated title»).** The title
   `<span>` goes; `titleForPath` stays exported for the pinned tests. On the left, below 768 px,
   the `Mark` (34 px, mockup 01) in `span.top-bar-mark`, or the back link when the route has one;
   the rail and sidebar media queries hide the mark (the rail and the sidebar carry the logo there).
   The bar stays flat on the canvas, 64 px plus `env(safe-area-inset-top)` at the top; the controls
   keep their order, names, classes and 44 px boxes.
9. **Top-bar controls raised, drawn by `app/ui` inside the existing links (product owner,
   2026-12-13, answer to Q1: raised as mockup 01 and DESIGN.md «Application shell», without
   changing the pinned top-bar tests and without breaking the lock).** The links keep their
   elements, classes, names, order and pinned shell.css rules (`.top-bar-actions a` 44×44,
   `.top-bar-actions .assistant-entry`, `.back-link`, `.entry-label` hidden below 480 px,
   `.bell-entry`, `.profile-entry`); shell.css gives them only layout (transparent, no fill, no
   shadow, so no button look on a link). Inside each of Asistente, Comunidad and the bell, the new
   ui `IconFace` (decision 11) draws the raised 44 px circle (`surface-raised`,
   `--shadow-raised-sm`, radius full, `action-text` icon) around the lucide icon, which stays the
   link's first `svg` at width 24 (the pinned «≥ 24» check). Asistente and Comunidad keep their
   `.entry-label` text beside the circle, visible from 480 px. The profile control's face is the
   `Avatar` (decision 10), raised the same way. Hover lift, press and the carved current state come
   from ui.css through the face's parent (`:hover >`, `:active >`, `[aria-current="page"] >`),
   motion only without reduced motion.
10. **Bell count and Avatar (DESIGN.md «Application shell», «Badges», «Page structure»).** The bell
    count is the ui `Badge`: `Bell.tsx` renders `<span className="bell-badge" aria-hidden="true">
    <Badge tone="count">{n}</Badge></span>` (the `.bell-badge` span stays, pinned by class and only
    present with a count; the bell's text stays exactly the count), and shell.css only positions
    `.bell-badge` on the circle's corner; the look (`attention` fill, `on-action` text, tabular
    figures) comes from `ui.css`. `Bell.tsx` has no lock exception and stays clean. The profile control (`.profile-entry`, «Perfil y ajustes» →
    `/app/ajustes`) shows the new ui `Avatar` with the member's initials when the profile is loaded,
    and the lucide `CircleUser` (24 px) while it is not (loading, error, or `TopBar` mounted without
    a provider). Initials are in DESIGN.md's Avatar recipe; the colour comes from decision 11.
11. **Three new shared components (DESIGN.md «Component layer»: a missing component is added to
    `app/ui/` with `ui.css` and the catalog; T04 left Tooltip and Avatar to the first task that
    mounts them, and the raised face of decision 9 is the `IconButton` recipe for a control whose
    element is not a ui button).**
    - `Avatar({ name })` — an `svg` (`width`/`height` 40, viewBox 40×40, `aria-hidden`, class
      `ui-avatar ui-avatar--<tone>`) with a circle and the initials (first letter of the first and
      last words, upper-case, «Valentina Ruiz» → «VR», «Ana» → «A») in Figtree 600 at
      `--text-label`, centred; raised small (`--shadow-raised-sm`, radius full) because in the top
      bar it is the face of the profile control (mockup 01 draws it raised). Drawn as an svg so the
      pinned «first svg of each top-bar control is at least 24 wide» keeps holding. The tone is
      deterministic from the name (a sum of its code points modulo 3) among three fills (product
      owner, 2026-12-13, answer to Q2): `sage` (`action-pill`), `terracotta` (`attention-soft`) and
      `sand` (`caution-soft`), all with `text-primary` initials (8.14 to 10.96:1 as measured in
      DESIGN.md; the earlier `caution` on `caution-soft` pair sat at 4.53:1, the AA limit).
      `AVATAR_TONES = ["sage", "terracotta", "sand"]` joins `variants.ts`; a lower-case
      `avatarTone(name)` and `initials(name)` are exported from `Avatar.tsx` for the tests (only
      PascalCase exports count as components in the catalog test). DESIGN.md's 64 px profile size
      is left to the task that first shows an avatar on a profile (T12).
    - `IconFace({ icon })` — `span.ui-icon-face`, `aria-hidden` (the enclosing link or control
      carries the name): the raised small 44 px circle of DESIGN.md «Buttons» (`IconButton`'s
      recipe: `surface-raised`, `--shadow-raised-sm`, radius full, `action-text` icon) for an icon
      control whose element belongs to the caller, here the top-bar links. It takes no
      `className`, like every ui component. In `ui.css`: `:hover > .ui-icon-face` lifts 1 px and
      `:active > .ui-icon-face` takes `--shadow-pressed` (transition `--duration-base` /
      `--ease-out`, only under `prefers-reduced-motion: no-preference`), and
      `[aria-current="page"] > .ui-icon-face` is carved (`surface-card`, `--shadow-carved`) like
      the active tab. The icon keeps the size the caller gives it (24 px in the top bar).
    - `Tooltip({ children })` — a client component rendering `span.ui-tooltip`, `aria-hidden` (the
      anchor carries the accessible name), raised (`surface-raised`, `--shadow-raised-sm`,
      `--radius-md`, `text-primary`, `--text-caption` 600, no wrap), absolutely placed at the end
      of its positioned parent and centred vertically, on `--z-tooltip`; hidden (`visibility:
      hidden; opacity: 0`) until its parent is hovered or holds keyboard focus (`:hover >
      .ui-tooltip:not(.ui-tooltip--dismissed), :focus-visible > .ui-tooltip:not(.ui-tooltip--dismissed)`
      in `ui.css`), with a `--duration-fast` / `--ease-out` fade only under
      `prefers-reduced-motion: no-preference`. **Dismissible (WCAG 2.1 SC 1.4.13, DESIGN.md
      «Accessibility Baseline»):** while mounted it listens for Escape on the document and then adds
      `ui-tooltip--dismissed`, which hides it without moving the pointer or the focus; the class
      goes when the pointer leaves its parent or the focus leaves it (`pointerleave`, `focusout` on
      the parent), so the next hover or focus shows it again. The rail link is
      `position: relative` in shell.css. Every later Tooltip reuses this component.
    - All three join `app/ui/index.ts`, the catalog (specimens: three avatars, one per tone, with
      sample names; an `IconFace` with a lucide icon inside a plain focusable anchor; a focusable
      anchor holding a Tooltip, laid out by `catalog.css`; the catalog still imports only `../ui`,
      `lucide-react`, `react` and its css) and the `COMPONENTS` table of `ui-catalog.test.tsx`
      (`Avatar: { variants: ui.AVATAR_TONES, states: [] }`, `IconFace: { states: [] }`,
      `Tooltip: { states: [] }`). `ui.test.tsx` gains three unit tests (decision 14).
12. **One title per screen (NAV-048).** Besides the top bar, Hoy's timeline heading «Hoy» becomes
    «Sesiones de hoy» (the region's existing accessible name, so no new copy); the section keeps its
    `aria-label`. `hoy/Hoy.tsx` stays a T07 exception (T07 redesigns Hoy). The other six screens
    already render one `h1`.
13. **The logo on public screens (DSN-R08, DSN-019).** `AuthFrame` shows the `Mark` (48 px) in
    `header.auth-brand` instead of the text «FitOS» (login, registro, the recovery and verification
    screens and onboarding); `auth.css` drops the brand's font declaration and sizes the mark.
    `PublicProfile` shows the `Mark` (40 px) instead of `<strong>FitOS</strong>`, sized in
    `community.css`. DESIGN.md «Identity and Metadata» lists the lockup for auth screens while
    DSN-R08 and DSN-019 (frozen) say the compact mark on the public screens and login: the plan
    follows the cases and records this as a fitos-docs finding after the plan closes and before
    implement.
14. **Tests.**
    - New, frozen (`tests/nav.test.tsx`): `the_bottom_bar_floats_inside_the_safe_area` (NAV-047),
      `each_screen_shows_its_title_once` (NAV-048), `cerrar_sesion_lives_at_the_end_of_ajustes`
      (NAV-035) and `the_shell_and_public_screens_show_the_logo` (DSN-019), each described in its
      verification part. The NAV-048 test builds the async pages (`Entreno`, `Nutricion`, Progreso)
      by awaiting them with empty `searchParams` and stubs `fetch` with a request that never
      answers, so every screen renders its loading state (its headings do not depend on data).
    - New, task contribution (`tests/shell.test.tsx`): `the_shell_and_ajustes_follow_the_v3_recipes`
      (DSN-024).
    - New, component (`tests/ui.test.tsx`): `the_avatar_shows_initials_on_a_stable_tone` (initials,
      tone stable for a name and within `AVATAR_TONES`, all three tones reachable, `text-primary`
      initials on each fill in ui.css, svg 40 wide and hidden from assistive technology);
      `an_icon_face_is_a_raised_circle_inside_its_control` (`aria-hidden` span holding the icon,
      ui.css raised small recipe, the hover, pressed and carved-current rules through the parent,
      motion only without reduced motion); and `a_tooltip_shows_on_hover_and_focus_only`
      (`ui.css` rules: hidden by default, shown under `:hover >` and `:focus-visible >` unless
      dismissed, raised recipe, `--z-tooltip`, motion only without reduced motion; Escape on the
      document adds `ui-tooltip--dismissed`, and `pointerleave` or `focusout` of the parent removes
      it).
    - Every new and changed CSS rule is one declaration per line (D06); `shell.css` is rewritten in
      that form, keeping the pinned selectors and values.

### Pinned assertions that change (each forced by a frozen case)

| Test (name unchanged) | Change | Forced by |
| --- | --- | --- |
| `tests/nav.test.tsx` `cerrar_sesi_n_is_a_styled_secondary_button` | Renders the Ajustes page instead of the shell on Hoy. `className` `"logout-button"` → contains `ui-button` and `ui-button--secondary`; shell.css `.logout-button` {min-height 44px, border 1px solid border-strong, font inherit} → ui.css `.ui-button` {min-height `var(--control-height)`, `font-family: var(--font-body)`, background `--surface-raised`, `--shadow-raised-sm` as its boundary (DESIGN.md «Buttons»: secondary)} and scale.css `--control-height: 44px`. Pressing it still calls the logout once. | NAV-035 as modified (only at the end of Ajustes, D20) and DSN-R04 (no class on a direct control outside `app/ui`; the secondary look is the shared recipe). |
| `tests/session.test.tsx` `logout_ends_session_and_navigates_to_login` | Renders the Ajustes page instead of `Shell`; same click, same `router.replace('/login')` and single logout. | NAV-035 / D20 (the shell has no sign-out control). |
| `tests/theme.test.tsx` `the_chosen_theme_is_painted_first` | Logout step: after the reload on Hoy, the member moves to `/app/ajustes` (the same `AppLayout` rerendered with the Ajustes page) and presses Cerrar sesión there; every theme assertion stays. | NAV-035 / D20. |
| `tests/nav.test.ts` `the_top_bar_opens_comunidad_and_the_bell` | The Shell's child becomes the Comunidad screen (`community/Comunidad.tsx`, whose requests `communityFetch` already answers) instead of the text «Contenido». `header.querySelector('span')?.textContent === 'Comunidad'` → the screen has exactly one `h1`, «Comunidad» (NAV-018's «the title is «Comunidad»» kept in its own test), and the header has no text outside its back link and controls (no section title); `titleForPath('/app/comunidad') === 'Comunidad'` and every other assertion (including one `a[href="/app/comunidad"]` in the document) stay. | NAV-048 and NAV-R01 as modified («MUST NOT repeat the title of the screen»). |

Test setup only (no assertion): `tests/settings.test.tsx` adds `useRouter` to its
`next/navigation` mock, because the Ajustes page now holds Cerrar sesión, which navigates
(NAV-035). `tests/ui-catalog.test.tsx` gains the Avatar, IconFace and Tooltip rows (extension).
`tests/consistency.test.ts` deletes the two T06 entries (required: stale entries fail).

## Impact and regression

- Every screen inside `/app` (the shell surrounds them) and the auth, onboarding and public profile
  screens (their header). No route, API, contract, data or copy change besides «Sesiones de hoy».
- The pinned behaviour listed in the audit keeps passing unchanged except the four rows above. Risky
  spots and how they are kept: the top-bar classes, sizes and svg widths (decisions 8–10: the
  lucide icon stays the first `svg` of each link, inside the `IconFace`); the tab
  link texts (the tooltip text stays inside the rail link; the logos are not links); the exact
  focused-flow rules; the bell's text (the `Badge` text is the count, the face and icon have no
  text, the Avatar is not in the bell); `getByRole('status')` in
  `error-pages` and `com` (the shell adds no status or alert); `getByRole('img', { name: 'FitOS' })`
  in `error-pages` runs outside the shell; `moving_between_screens_keeps_the_shell` (no new
  remount: logos and avatar are static children).
- The area rules that still style controls inside Ajustes (`.account input`, `select`) stay for T13;
  only the button and alert rules are narrowed. Other area stylesheets are untouched besides the
  logo sizing in `auth.css` and `community.css`.
- The `:not(.ui-button)` and `:not(.ui-callout)` selectors are themselves shared-class violations
  (a `.ui-*` class in a stylesheet outside `app/ui`), tolerated only because `account.css` stays a
  T13 exception: T13 must remove them when it migrates the account screens (noted for T13).
- The narrowing is visible beyond Ajustes' index: every ui `Button` inside an Ajustes screen loses
  the area's primary paint, including the `ConfirmDialog` buttons of the time-zone confirmation in
  Perfil (`ProfileForm`, T05), which now show the ConfirmDialog recipe (secondary Cancelar, primary
  «Confirmar y guardar») as DESIGN.md intends. `profile.test.tsx` asserts names, focus and order,
  not colours, so it is unaffected.
- Lock: after the phases, `shell/Shell.tsx` and `shell/shell.css` have no violation, so their
  entries go (85 − 2 = 83 remain, T07–T13). `app/account/SignOut.tsx` is new and must be lock-clean;
  `app/app/ajustes/page.tsx` stays clean (route tree rule).
- Verification: `implement … --full-suite` (cross-cutting task), plus `npx tsc --noEmit` and
  `next build`, reported with the results.
- Regression: the pinned tests named in the audit (top bar, profile, bell, shell navigations,
  focused flow, back links, 44 px controls, theme, settings, catalog and lock) run in the full
  suite; no case outside this task's five changes its expected result.

## Phase shell-components

Goal: `Avatar`, `IconFace` and `Tooltip` in `app/ui` (decision 11). Files: `app/ui/Avatar.tsx`,
`app/ui/IconFace.tsx`, `app/ui/Tooltip.tsx`, `app/ui/index.ts`, `app/ui/variants.ts`
(`AVATAR_TONES`), `app/ui/ui.css` (three sections, only tokens, one declaration per line, motion
under no-preference), `app/catalog/Catalog.tsx` and `app/catalog/catalog.css` (specimens),
`tests/ui-catalog.test.tsx` (three rows), `tests/ui.test.tsx` (three unit tests). Independent of the other phases
(`review_depends_on: []`). Checks: catalog, design-system tokens and motion, the style-helper guard
and the lock (`app/ui` is out of the lock's scope; the catalog stays violation-free).

## Phase sign-out

Goal: decisions 1–3. Files: new `app/account/SignOut.tsx`; `app/app/ajustes/page.tsx` renders it
at the end of its section; `app/account/account.css` (the narrowed button and alert rules, the
carved menu and the full-width menu rows). Tests that render the Ajustes page alone, so they pass
with this phase: the adapted `cerrar_sesi_n_is_a_styled_secondary_button` (`nav.test.tsx`) and
`logout_ends_session_and_navigates_to_login` (`session.test.tsx`) rows of the table above, and the
`settings.test.tsx` mock. The account screens' tests (`preferences`, `profile`, `security`,
`privacy`) and `off.test.tsx` (reads account.css) run to check the narrowed rules change nothing
they assert. The NAV-035 frozen test and the theme logout step render the shell too, so they belong
to phase `shell`. Independent of the other phases for review (`review_depends_on: []`): it adds a
component and touches no shell file.

## Phase shell

Goal: decisions 4–10 and 12. Files: `app/shell/Shell.tsx` (no logout), `Sidebar.tsx`, `Rail.tsx`,
`TopBar.tsx` (the mark, no title, an `IconFace` in Asistente and Comunidad, the Avatar through
`useProfile`), `BottomBar.tsx`, `TabLink.tsx` (no `title` prop), `app/community/Bell.tsx` (its icon
in an `IconFace`, its count as a count `Badge` inside the `.bell-badge` span), `shell.css`
(rewritten one declaration per line: the recipes of decisions 5–10, the pinned selectors and values
kept, the `.logout-*`, `.wordmark` and `.top-bar > span` rules removed, `.bell-badge` reduced to
its position, no `--action-primary`, `--surface-raised` or raised shadow on a link), `logo.css`
(only if the logo sizes need a shared rule; sizes live in shell.css otherwise) and
`app/hoy/Hoy.tsx` (the heading). Tests: `the_bottom_bar_floats_inside_the_safe_area`,
`each_screen_shows_its_title_once` and `cerrar_sesion_lives_at_the_end_of_ajustes` in
`nav.test.tsx` (the last needs both the shell without its logout and Ajustes with SignOut); the
logout step of `theme.test.tsx` `the_chosen_theme_is_painted_first` (it rerenders `AppLayout`,
the shell plus the Ajustes page, so it needs the shell without its button); the adapted
`the_top_bar_opens_comunidad_and_the_bell` in `nav.test.ts`;
`the_shell_and_ajustes_follow_the_v3_recipes` in `shell.test.tsx`; and the pinned shell, top-bar,
bell, focused-flow, catalog, error-page, tab-memory and Hoy tests listed. Depends on
`shell-components` (Avatar, IconFace, Tooltip) and `sign-out` (the logout leaves the shell only once
Ajustes has it).

## Phase public-logo

Goal: decision 13. Files: `app/auth/AuthFrame.tsx`, `app/auth/auth.css`,
`app/community/PublicProfile.tsx`, `app/community/community.css` (both CSS files stay their tasks'
exceptions). Test: `the_shell_and_public_screens_show_the_logo` (DSN-019), which checks the
shell's lockup and marks together with login and the public profile, so the phase depends on
`shell` (`review_depends_on: [shell]`) and the test passes once both have landed; the auth,
onboarding, theme (login heading) and community tests run unchanged.

## Phase shell-lock

Goal: delete `"shell/Shell.tsx": "T06"` and `"shell/shell.css": "T06"` from `EXCEPTIONS` in
`tests/consistency.test.ts`; `every_exception_names_its_task` then proves both files are clean and
no other entry became stale, and `a_direct_control_outside_ui_fails_the_check` proves the new
`SignOut.tsx`, the changed `Bell.tsx` and `TopBar.tsx`, the Avatar, IconFace and Tooltip specimens and
the changed account, auth and community files add no unlisted violation. Depends on every other phase (they produce the clean files).
