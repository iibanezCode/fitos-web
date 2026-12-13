# Plan T12 (fitos-web): Comunidad on the shared components

Proposal `nature-overhaul` (frozen), base `188dd68` (develop with web T01–T11 integrated; drafted on
`6fcdf1d` and re-read on `188dd68`: T09–T11 left the community files and `com.test.tsx` untouched; this
plan uses T10's `Callout` `level` and Field error as the alert's own text, and joins the 44 px test's
no-link-or-control sheet block that T09–T11 built). Case: DSN-030 (DSN-R10, manual; this task adds
its automated contribution). Sources: DESIGN.md v3.0 («Depth system», «Component layer», «Buttons», «Cards», «Inputs and forms», «Dialogs
and sheets», «Navigation and segmented controls», «Badges, chips, and status», «Feedback», «Page
structure» Avatar, «Social surfaces», «9. Community and public profile», «Responsive Baseline»),
decisions D05, D06, D17, D22, `INVENTARIO.md` §0, §6 (community rows), §A.2, §B.11–13, the T04–T11
plans and notes, and the product owner's dead-CSS decision of 2026-12-13 recorded as finding
`fitos-web-T05-F90fb6dcb7a164735b5997d31bfcfbe69` (T12 revises `com.test.tsx` 476, 525 and 648–655 and
deletes the dead `.community-sheet` rules; `.community-sheet::backdrop` is the rule that blocks
DSN-009 in T14).

No persisted data, backend or contract change (`changes_data: false` everywhere). No new copy: every
text comes from the current community code. No concept (DSN-030 has none), no Recharts, no Stitch.
The Docker stack is not touched. No prototype: code, tests, specs and inventory were read, plus one
probe (the svg text of the ui `Avatar` is found by `getByText` and is the wrapper's `textContent`).

Revision 3 (after the re-check of operation c9314660cd1f4ce8): a long handle in the Blocked
`ListRow`s is shortened instead of overflowing at 390 px (`.ui-list-row-text` with one `minmax(0, 1fr)`
column and a block-level handle; decision 8, phase community, the owned test).

Revision 2 (after the independent review of operation d0fe3de2348d4002): profile figures are shared
`Figure`s and Blocked and notification rows `ListRow`s, with the pinned friend and request rows
declared as a DSN-R04 deviation (decision 8, finding item 12c); `.community-card`, the public loading
wrapper, the `.community-avatar` base rule and the Avatar's tone name are settled (decisions 4, 6, 10);
the `consistency.test.ts` references are corrected and the revised checks that already pass at base
are named (*Pinned assertions that change*); the status containers stay mounted (decision 4).

## Product owner's answers (2026-12-13)

- **Q1 — Request rows.** INVENTARIO §6 made «Aceptar» the primary of each row; DESIGN «Cards» allows
  one primary per card and a card can hold several requests. «Aceptar» is secondary and «Rechazar»
  tertiary; «Cancelar solicitud» stays secondary (decision 1).
- **Q2 — Initials.** Comunidad shows the server's initials (the contract's first two words) through
  the new `Avatar` `initials` prop; the top bar stays as T06 left it (the ui helper's first and last
  word). The difference, and DESIGN §9's «block» on request rows that the app does not have (T12
  adds none), go into a non-blocking fitos-docs finding (decisions 6, 12).

## Audit (base 188dd68)

- **Routes.** `/app/comunidad` renders `Comunidad` (h1 «Comunidad»; profile column: HandleForm,
  summary, Privacy, Preview; social column: AddFriend, Friends, Requests, Blocked);
  `/app/notificaciones` renders `NotificationsPage` (h1 «Notificaciones»); `/u/[handle]` renders
  `PublicProfile` outside the shell (header with the mark and «Entrar»; h1 = the name). The pages
  need no change.
- **Lock.** 11 T12 entries: `community/{AddFriend, Blocked, Comunidad, Friends, HandleForm,
  NotificationsPage, Preview, Privacy, PublicProfile, Requests}.tsx` (raw `<button>`, `<input>`,
  `<select>`, `<textarea>`, classes on them) and `community.css` (three button blocks
  `.community-notifications button`, `.community-screen button`, `.community-sheet button`; field
  selectors; `.community-sheet::backdrop`; `.community-button` drawn as a button on a link).
  `BlockSheet`, `ReportSheet` (ui `ConfirmDialog`/`Sheet` since T05), `Bell` and `UnreadCount` are clean.
- **Defects against DSN-R10.** The default button is primary here and secondary everywhere else
  (inventory §0); text on `surface-sunken` (`.community-sunken` previews, privacy fieldsets, the
  public sign-in card, `.community-chip`); bordered flat cards instead of carved; a focus outline at
  offset 0 that overrides the global 2 px / 3 px ring; `⋯` as a text glyph; avatars as tinted spans;
  two columns from 768 px, where the rail leaves each column under 320 px.
- **D05.** `Dialog.tsx` emits no community class: the compatibility is only the dead
  `.community-sheet*` rules, `DIALOG_CSS_ALLOWED` and line 554 of `consistency.test.ts`. `aria-modal`
  stays (pinned by DSN-012, `assertModal` and settings-a11y). `Dialog.tsx` does not change.
- **Pins that drive the markup** (`com.test.tsx`, `nav.test.ts`, `nav.test.tsx`): `p.community-summary`
  text «@ana Privado»; `p.community-muted` «@handle»; `strong.community-handle` (exact class, title);
  `li.community-friend` with a `[role=group]`, `li.community-request`; `.community-avatar` text = the
  initials; headings whose `closest('section')` is their card; a `fieldset` around each visibility
  select; «4 semanas de racha» as one text node; «Volver al inicio» a link; identical markup for every
  unavailable profile; the dialogs are `DIALOG` with `aria-modal`; layout rules of the friend and
  request rows, `.community-avatar`, `.community-public main`, a `(min-width: 768px)` query.

## Decisions

1. **Buttons** (DSN-030 «the default button is the same as in the rest of the web»). Every raw button
   is `Button`, secondary by default; one primary per card: «Guardar nombre de usuario» (first handle;
   «Cambiar nombre de usuario» stays secondary), «Guardar biografía», «Enviar solicitud», «Marcar todo
   como leído», «Añadir amigo» (public page). «Quitar amigo» and «Bloquear» are `danger` (each opens a
   `ConfirmDialog`, DESIGN «Buttons»); «Reportar», «Desbloquear», «Cargar más», «Elegir mi nombre de
   usuario», «Cambiar la visibilidad» and Comunidad's and Notificaciones' «Reintentar» are secondary;
   the public page's full-screen «Reintentar» (busy and error states) is primary (DESIGN «Feedback» as
   recorded by the T04 finding). Request rows (product owner, Q1): «Aceptar» secondary, «Rechazar»
   tertiary, «Cancelar solicitud» secondary, so the request cards have no primary.
   The friend row's `⋯` is a quiet `IconButton` (lucide `Ellipsis`, same name and `aria-expanded`)
   inside `span.community-more`, the 44 px grid cell the pinned rule keeps. Links: «Volver al inicio»
   and «Iniciar sesión» are primary `ButtonLink`s, «Entrar» a tertiary `ButtonLink`.
2. **Cards.** Each `section.community-card` becomes `Card as="section"` (carved) with the same
   `aria-labelledby`; Handle and Privacy keep their ids (`community-handle`, `community-privacy`,
   `tabIndex -1`) on a wrapping `div`, because `Card` takes no id. Nothing carved sits in a carved
   card (DESIGN «Depth system»; `Callout` is carved too, as T10 applied): lists and privacy rows inside
   a card are divided by `border-subtle`, and `Callout`s sit beside cards, never inside one. The
   Preview is a flat `Card` (decision 7). On the public page the signed-in actions are a plain row of
   buttons under the profile card (no card: today's sunken box goes).
3. **Fields.** `Field` (handle, friend handle; hint and error through the component), `Textarea`
   (bio), `Select` (four visibility selects, label «Quién puede verlo», the existing `aria-label`, error
   through `error`), each select still inside its `fieldset` (legend, explanation, «Guardado» status).
4. **Feedback.** Errors are error `Callout`s (`alert`, `level` 2 where an h2 exists today, with
   «Reintentar») at page or column level: Comunidad's four load errors, Notificaciones' load and
   mark-all errors, the request and Blocked action errors (moved from inside the Blocked card to just
   above it, as Requests already does) and the public page's action error (above the action row).
   Page-level notices are info `Callout`s inside a `role="status"` container: «Cambios guardados.»,
   «Todas las notificaciones están marcadas como leídas.», the public page's «Solicitud enviada a @x»,
   and «Hemos recibido tu reporte.» (inside the raised Sheet). Inside a card a confirmation stays an
   inline `role="status"` line in `action-text` (AddFriend's «Solicitud enviada a @x», Privacy's
   «Guardado»), and Privacy's «La opción Público no está disponible todavía…» and «Todo está en
   Privado…» are plain paragraphs. The `role="status"` containers of the Comunidad notice, the
   Notificaciones notice, the public notice and AddFriend's line stay mounted while their screen state
   is shown and only their content changes, so every screen reader announces it. The public sign-in
   prompt is an info `Callout` with the «Iniciar sesión» `ButtonLink`. The public page's busy, error
   and missing states are a carved `Card` with the h1, the text and the action (busy and error inside a
   `role="alert"` wrapper, as today); its loading state keeps the status and the skeleton blocks in a
   carved `Card` that replaces `div.community-card` (carved-small blocks inside a carved card, DESIGN
   «Depth system»). Loading texts and the `.community-skeleton` blocks stay (skeletons are T14).
5. **Status pills.** The summary chip is a `Badge` (Privado `neutral`, Compartido `positive`, as
   DESIGN «Social surfaces»); notification rows show `Badge` «Sin leer» (`positive`) or «Leída»
   (`neutral`). Copy unchanged.
6. **Avatar** (shared layer, DESIGN «Page structure»: 40 px in lists, 64 px on profiles). `Avatar`
   gains `size` (`AVATAR_SIZES = md | lg`, 40/64 px) and `initials` (the text to draw; default the
   computed one), because the community contract defines the server's initials (first two words) and
   they must be shown as given (product owner, Q2). The top bar keeps the computed initials (T06).
   Community avatars render `<span class="community-avatar">` around `Avatar name={display_name ??
   handle} initials={server initials}` (the tone comes from the display name, else the handle):
   friend rows (`md`), own profile and public profile (`lg`), preview (`md`). The base
   `.community-avatar` rule keeps only `display: inline-flex`, the centring and `flex: none` (pinned,
   com.test 691) with no size, fill or colour, so the 64 px Avatar is not boxed; the 40 px friend-row
   rule stays as pinned (579, 692). Catalog specimen for `lg`.
7. **Preview** is a flat `Card as="section"` (heading «Vista previa», its sentence, `Segmented`
   buttons «Ver como») holding what the viewer sees: a carved `Card` with the public page's body (DESIGN
   §9: «same layout as `/u/{handle}`»: avatar, name, bio and the figures), or the info `Callout` «Nadie
   ve nada todavía.» with its text and «Cambiar la visibilidad», or the error `Callout` with
   «Reintentar». The figures are one new `community/ProfileFigures.tsx`, shared by the preview and the
   public page, that renders a `dl` of shared `Figure`s: label «Racha de entrenamiento», value «N
   semanas de racha»; label «Completadas esta semana», value «N sesiones esta semana» (both texts exist
   in `PublicProfile.tsx`; the value stays one text node, as com.test 596/680 find it).
   `community.css` places the `dl` only (grid, gap); figure type is `ui.css`'s.
8. **Rows** (DSN-R04 «list rows»). Blocked members and notifications are `ListRow`s inside the
   existing `ul.community-list`: Blocked — title `strong.community-handle` with its `title` (pinned,
   com.test 661–662), detail «Bloqueado el …», action the secondary «Desbloquear» `Button`;
   notifications — title the summary, detail the date, value the `Badge`. Friend rows
   (`li.community-friend`, its grid rule and `[role=group]`, com.test 566–581, 651) and request rows
   (`li.community-request`, its flex rule and `strong.community-handle`, 657, 663–672, 686–696) stay
   raw `li`s built from `Avatar`, `IconButton` and `Button`, because the pinned tests read their
   classes and structure: a declared DSN-R04 deviation, recorded in the decision-12 finding (as T08 did
   for MacroLine). Their row rules in `community.css` are scoped to `.community-friend` and
   `.community-request`, so they do not restyle the `ListRow`s; the separate `.community-list li >
   div` rule with only `overflow-wrap: anywhere` stays as com.test 656 matches it exactly.
   A 30-character handle (about 250 px) must not push «Desbloquear» out or scroll sideways at 390 px:
   `ui.css` gives `.ui-list-row-text` `grid-template-columns: minmax(0, 1fr)` (its implicit `auto`
   column grows to the content today; the fixed track lets the text column shrink, for every
   `ListRow`), and the pinned `.community-list .community-handle` rule gains `display: block`, so its
   `white-space: nowrap`, `overflow: hidden` and `text-overflow: ellipsis` shorten the handle inside
   the row; the full handle stays in its `title`. No test reads `.ui-list-row-text`; the other
   `ListRow` users (Nutrición, Entreno, Asistente, the catalog) keep their layout, since one
   `minmax(0, 1fr)` column only removes the content-based minimum.
9. **Layout.** `community.css` rewritten one declaration per line (D06), lock-clean (no control or
   `a` selector, no `.ui-*`, no control token, no `outline`): layout, dividers and the pinned row
   rules only; text only in `text-*` roles and `action-text` (the inline status lines);
   `surface-sunken` only on `.community-skeleton`; no literal z-index. The grid keeps its `(min-width:
   768px)` query with `repeat(auto-fit, minmax(min(100%, 320px), 1fr))`: one column with the rail at
   768 px, two from the sidebar (DESIGN «Responsive Baseline»: two columns only when each stays ≥ 320
   px). At 390 px every control is a shared one of at least 44 px; request and friend actions wrap
   under the text as today.
10. **Dead CSS** (product owner, 2026-12-13). Deleted with the tests that read them: `.community-card`
    (the bordered flat card; every user becomes a ui `Card`), all `.community-sheet*` rules,
    `.community-button`, `.community-public-header a`, `.community-public a:focus-visible`, the button
    and field blocks, `.community-notice`, `.community-chip*`, `.community-field-error`,
    `.community-sunken`, `.community-avatar.big` and the size, fill and colour of `.community-avatar`.
    `DIALOG_CSS_ALLOWED` goes, so no `::backdrop` remains outside `app/ui`.
11. **Lock.** The 11 T12 entries leave; none added.
12. **fitos-docs finding** (product owner, Q2; recorded after the plan closes and before
    implementation, non-blocking): (a) the community avatar shows the contract's initials (first two
    words) while the top bar's `Avatar` computes first and last word, so a three-word name reads
    differently; (b) DESIGN.md §9 «Friend requests as one-decision rows: accept, decline, block»
    names a block action the request rows do not have; T12 adds none; (c) the DSN-R04 deviation of
    decision 8: friend and request rows stay community-built `li`s from shared parts, not `ListRow`,
    because pinned COM tests read their classes and structure.

### Pinned assertions that change (names unchanged; forced as stated)

1. `com.test.tsx` `the_block_sheet_explains_its_consequences` (476) and
   `the_report_sheet_collects_a_reason_and_confirms_generically` (525): `.community-sheet h3` →
   `ui.css` `.ui-dialog-title` has `overflow-wrap: anywhere`, and the opened dialog's title element is
   `.ui-dialog-title`. Forced by F90fb.
2. `com.test.tsx` `comunidad_works_at_every_width_and_theme`: 648–650 and 655 → community.css uses no
   `.community-sheet` and no `::backdrop`; `ui.css` `.ui-dialog::backdrop` uses `--scrim`, mobile
   `.ui-dialog` is `position: fixed; inset: auto 0 0 0`, `.ui-dialog-surface` scrolls (`overflow-y:
   auto`, a `dvh` max height in both queries) (F90fb). 643 `.community-screen button` 44 px → the
   rendered Blocked and Requests buttons are `.ui-button` and `ui.css` `.ui-button` has min-height
   `var(--control-height)` = 44 px in `scale.css`. 644 control `:focus-visible` rules in community.css
   → community.css sets no `outline` and `base.css` `:focus-visible` is 2 px `--focus-ring` at 3 px
   offset. 643–644 forced by the lock (DSN-R04: no control selector outside `ui.css`).
3. `nav.test.tsx` `the_interactive_controls_reach_44_px` (the `.community-button` line, 355): removed,
   and `community.css` joins the `styled()` block T09–T11 built (the sheets that style no `a`, `button`
   or `select`; every action a shared control whose 44 px the same test checks through
   `--control-height`). Forced by the lock (the link drawn as a button becomes `ButtonLink`) and the
   dead-CSS rule.
4. `consistency.test.ts` `one_dialog_implementation_remains` (frozen DSN-013): `DIALOG_CSS_ALLOWED`
   (declared at 314 with its comment at 313, read at 392 inside `dialogCheck`) is removed, so
   `dialogCheck` flags any `::backdrop` outside `app/ui`; the assertion at 517 (the rule is still used)
   becomes «community.css has no `::backdrop`», and the comment at 514 («except the rule com.test.tsx
   reads (D05)») is updated. Forced by F90fb.

**Which revised checks fail at base.** The community.css parts (no `.community-sheet`, no
`::backdrop`, no `outline`, no `a`/`button`/`select` selector), the rendered `.ui-button` check and the
dialog check without the allowance fail at base. The replacements for 476/525 and the `ui.css` parts
of the 648–650 replacement already pass at base, because T05 moved every community dialog to the
shared Dialog; the old checks passed at base too. They are kept because they test the live dialog
instead of a dead rule; the implementer does not show them failing against base.

### New tests

- `tests/com-design.test.tsx` (owned, DSN-030 contribution): `comunidad_follows_the_v3_recipes` —
  Comunidad with a profile, a friend, an incoming and an outgoing request and a blocked member,
  then a handle error; NotificationsPage with read and unread rows; PublicProfile signed in and
  signed out. Every button is a shared control; at most one `.ui-button--primary` per card and the
  named primaries; Quitar amigo and Bloquear `danger`, Reportar and Comunidad's Reintentar secondary;
  Aceptar secondary, Rechazar tertiary and no primary in the request cards; cards carved, no
  `.ui-callout` or carved card inside a carved card; Preview a flat card with a `ui-segmented`;
  blocked and notification rows are `ui-list-row`s, a 30-character blocked handle sits in a
  `ui-list-row` whose `.ui-list-row-text` has `grid-template-columns: minmax(0, 1fr)` in `ui.css` and
  `.community-list .community-handle` is `display: block` with nowrap, hidden overflow and ellipsis
  (jsdom does not lay out, so the rules are read); the public figures are `ui-figure`s in a `dl`;
  avatars `ui-avatar` with the server initials, `lg` (64 px) on profiles; badges for the summary and
  notifications; the invalid handle is a `ui-control` with `aria-invalid`; community.css as decision 9
  (text roles and `action-text`, sunken only on skeletons, no z-index, no `.ui-`, no outline, no px
  width over 390, the 320 px column floor, no size on `.community-avatar`). It reads CSS only through
  `readCss`/`injectStyles` with the `app/` path built inside the call (T01 guard).
- `tests/ui.test.tsx` (owned): `the_avatar_has_a_profile_size_and_given_initials`.
- `consistency.test.ts`: the 11 entries removed.

### Implementer notes

- Tests read app files only through `readCss`/`readSource`/`injectStyles`, the `app/` path built
  inside the call.
- Keep a separate `.community-list li > div` rule with only `overflow-wrap: anywhere` (com.test 656).
- Show failing at base only the checks listed above as failing at base.

## Impact and regression

Comunidad, Notificaciones, the public profile and the catalog's Avatar specimen change visibly;
`Avatar` gains opt-in props (top bar unchanged). The task touches `app/ui`, so implementation runs
`implement … --full-suite` (the helper runs the suite); locally only the touched test files, `npx tsc
--noEmit` and a production build, and the new tests and the revised checks that fail at base shown
failing against the base `app/`. Regression: COM web tests (com.test.tsx), NAV-018/NAV-048 (nav tests),
DSN-R04 lock, DSN-012/013 dialogs, DSN-003/DSN-006, the catalog.

## Phase avatar

`Avatar` `size`/`initials` and `AVATAR_SIZES` (`Avatar.tsx`, `variants.ts`, `ui.css`), the catalog
specimen, the owned ui test (decision 6).

## Phase community

`ui.css` `.ui-list-row-text` one `minmax(0, 1fr)` column (decision 8), and every community screen
(decisions 1–11) in `AddFriend`, `Blocked`, `Comunidad`, `Friends`,
`HandleForm`, `NotificationsPage`, `Preview`, `Privacy`, `PublicProfile`, `Requests`, `ReportSheet`,
new `ProfileFigures.tsx`, and `community.css`; the four pinned revisions; the 11 lock entries removed.

## Phase design

`tests/com-design.test.tsx` (the DSN-030 contribution).

