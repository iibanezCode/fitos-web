# Plan T11 (fitos-web): Asistente — chat redesign, latest message and Enter to send

Proposal `nature-overhaul` (frozen), base `c703d1b` (develop with web T01–T10 integrated; drafted on
`6fcdf1d` and re-read on `c703d1b`). Cases: AIA-043 and AIA-044 (AIA-R10, automated), NAV-049
(the Asistente concept; automated and manual) and DSN-029 (DSN-R10, manual; this task adds its automated contribution). Sources:
DESIGN.md v3.0 («Assistant», «Cards», «Buttons», «Inputs and forms», «Badges, chips, and status»,
«Feedback», «Depth system», «Motion», «Layers, sizes and icons»), decisions D05, D06, D13 (the proposal
card in dark), D15 (chat behaviour; no streaming, no suggestions), D17, D19, D22; the accepted mockup
`assets/design-overhaul-inventario/maquetas/05-chat-asistente.html`, `INVENTARIO.md` §6c, the T04–T10
plans and notes, the T05 advisory (the Descartar dialog sits inside the `aria-live` region) and the
product owner's dead-CSS rule of 2026-12-13.

No persisted data, backend or contract change (`changes_data: false` everywhere). No new copy: every
text comes from the current code, the frozen cases, DESIGN.md «Assistant» or the accepted mockup
(«Propuesta», the placeholder «Pregunta por tus entrenos o tu nutrición», «Conversaciones», «Volver»,
the counter «0/2000»). No streaming, no suggested questions, no Recharts, no Stitch. The Docker stack
is not touched. No prototype: code, tests, specs, mockup and inventory were read, plus jsdom facts
(settable `scrollTop`, `isComposing` in `KeyboardEventInit`).

Revision 2 (after review of operation 59ee2f11da10451d): the screen height comes from the shell, not
from copied offsets (decision 2); the scroll test grows with its content and covers switching
conversation and the mobile list (AIA-043); the field's one-line start and shrink are asserted
(AIA-044); contrast is measured against the real background, and the member bubble is checked
(decision 8, DSN-029); the log is reachable from the keyboard (decision 3).

## Product owner's answers (2026-12-13)

- **Q1 — Mobile list.** Below 768 px the conversation list is its own view, as in mockup 05
  (decision 9).
- **Q2 — Trash buttons.** They keep the name «Eliminar» with the conversation title as their
  accessible description; the deviation from the mockup's «Eliminar «título»» is recorded in the
  concept manifest and the fitos-docs finding (decisions 9, 14, 15).
- **Q3 — Nueva conversación** (orchestrator, accepting the recommendation). One round `IconButton`
  «Nueva conversación» in the head row at every width instead of the desktop «Nueva» text button;
  deviation recorded (decisions 1, 14).
- **Q4 — Pending reply.** Today's behaviour stays: the question stays in the composer and enters the
  log with its answer; the dots show meanwhile (decision 5).
- **Q5 — Facts** (orchestrator, accepting the recommendation). The fact value and its unit are one
  text, forced by the pinned figure tests; deviation recorded (decisions 7, 14).
- **Q6 — Day separators** (orchestrator, accepting the recommendation). No «Hoy» separators: messages
  carry no date; deviation recorded (decision 14).
- **Q7 — A new reply.** The log scrolls to its end when a reply arrives (decision 3).

## Audit (base c703d1b)

- **Route.** `app/app/asistente/page.tsx` renders h1 «Asistente» and `Assistant`. `Assistant.tsx`
  states loading / error / off / ready; ready is `Conversations` (aside) beside `div.assistant-chat`
  (empty text or `Messages`), then `div.assistant-composer` (degraded alert with Reintentar, notice
  alert, busy status, labelled textarea, «Enviar» button). Nothing scrolls; Enter does nothing special;
  the textarea is 90 px and resizable; the question is added with its answer, never before.
- **Messages.** Articles with a «Tú»/«Asistente» line, text, range, a `dl` of facts under «Calculado
  por el servidor», source spans in `div[aria-label=Fuentes]`, `ActionCard`. The whole list is
  `aria-live="polite"`, and `ActionCard` renders its `ConfirmDialog` inside it (T05 advisory: announced
  twice).
- **Proposal card.** `section.assistant-action` with h3, entry list, «Sin identificar: …», a plain
  link «Revisar» and a `<button>` Descartar. Its colours are already tokens (`surface-card`,
  `text-primary`, since T02), so the D13 dark bug no longer reproduces at the base; the task still
  rebuilds the card and measures it in dark.
- **Lock.** Four T11 entries (`assistant/Assistant.tsx`, `Conversations.tsx`, `Messages.tsx`,
  `assistant.css`): raw `<button>`/`<textarea>`, a class on a button, and `button`/`textarea`
  selectors. `DeleteSheet.tsx` is clean. `consistency.test.ts` `DIALOG_SURFACES` names
  `assistant/Messages.tsx`, so `ActionCard` stays in that file.
- **Pinned constraints** (ai-assistant, ai-chat, ai-actions, nav.test.tsx): own-text figures («8
  sesiones», «1», «1.234,5 kcal», «Nutrición · 08/12/2026», range text, two «Almendras»); `Fuentes`
  with chips «Entreno»; no `a`/`b`/`img` in a plain `.assistant-message`; one text «Conversaciones»;
  conversation buttons matched by title whose first `span` is the title; the delete trigger named
  exactly «Eliminar»; one «Nueva conversación» button; one `status` («Estoy preparando…») while
  pending; the 404 alert's whole text; «Tu mensaje», «Enviar»; region «Acción propuesta», link
  «Revisar» with its href, focus back on Descartar; one h1 «Asistente» inside `main`; the 44 px
  entry `.assistant-action-controls a`.
- **Shared layer.** `Textarea` has `grow` (height follows `scrollHeight`, `max-height: 12rem`, then
  scrolls) but a visible label and a 88 px minimum; only the catalog uses `grow`. Since T10 every field
  merges a caller's `aria-describedby` and the error `<p role="alert">` is the message itself;
  `Callout` takes a heading `level`. `IconButton` is raised or quiet; `ListRow` (used by T07–T10
  screens) has no button mode; `Chip` static takes an icon; `Card` renders `section`/`ul` with a name;
  `Stat` shows its value as given. Since T10 the shell's padded text-link group is
  `:where(.shell-content [role=alert] a, .body-dialog a, .shell-content section > a)` (specificity
  0), so a `ButtonLink` keeps the ui padding anywhere. No chart on Asistente (the `ui-charts` scan
  list is unaffected).

## Decisions

1. **Screen.** `Assistant` owns the head row: `IconButton` «Conversaciones» (below 768 px, ready
   state), h1 «Asistente» (moved from `page.tsx`, rendered in every state, still the only h1 in
   `main`), `IconButton` «Nueva conversación» (ready, disabled while busy). `page.tsx` renders
   `<Assistant />`. The `section.assistant-screen` keeps its name «Asistente».
2. **Height and the fixed composer.** The shell owns its geometry, so no offset is copied. `shell.css`
   gains a fill mode: when `main.shell-content` holds an element with class `shell-fill`,
   `.shell-body:has(.shell-fill)` becomes a flex column `height: max(100dvh, 36rem)` and its
   `.shell-content` a flex column with `flex: 1`, `min-height: 0` and `width: 100%`, keeping the
   pinned literal paddings of each shell query (the bottom-bar reserve below 768 px and in short
   tablets, `--space-xl` with rail or sidebar, the focused padding); `.shell-fill` takes `flex: 1`,
   `min-height: 0`. `section.assistant-screen` carries `shell-fill`. A custom property in
   `shell.css` is not possible: DSN-003 (`feature_css_uses_only_defined_tokens`) accepts only
   properties defined in `tokens.css`, `scale.css` and `ui.css`, and `shell.test.tsx`/`nav.test.tsx`
   pin the literal top-bar height and content paddings, so a shared variable would still leave the
   literals and need two pinned changes. Inside the screen the chat panel is a flex column: the log
   (`flex: 1`, `min-height: 0`, `overflow-y: auto`), the notices and the composer at its foot; the
   composer never moves, only the log scrolls. At 390 × 667: top bar 64 px, content box 667 − 64 −
   24 − 100 = 479 px; head row 44 + 8 px gap; composer bar about 64 px plus an 8 px gap; the log about
   355 px. Under 576 px of height (36rem) the page scrolls instead and the log keeps about 264 px.
3. **Latest message.** The log (`div.assistant-log`, `role="log"`, `aria-live="polite"`, named by the
   h1 through `aria-labelledby`, `tabIndex={0}` with a `focus-ring` outline on `:focus-visible`, so
   the keyboard can scroll it in Safari and Firefox) is scrolled
   to its end (`scrollTop = scrollHeight`) in a layout effect whenever the messages, the pending
   indicator or the visible pane change: opening a conversation shows its latest message, the dots
   and a new reply scroll into view (product owner, Q7: the end of the log, not the reply's start). No
   smooth scrolling (no motion to gate).
4. **Composer** (`app/assistant/Composer.tsx`): a raised bar with the shared `Textarea` («Tu mensaje»,
   label visually hidden, placeholder from the mockup, `grow`, `rows={1}`, `maxLength=2000`, counter
   «N/2000») and a round primary `IconButton` «Enviar» (arrow icon), disabled when off, busy or empty
   as today. Enter (`key === "Enter"`, no Shift) sends; it is ignored and left alone while composing
   (`nativeEvent.isComposing` or `keyCode 229`); with empty text or a pending reply it is prevented
   and sends nothing (no notice, like the disabled button). Shift+Enter keeps the native new line. The
   field starts at one line (`--control-height-lg`) and grows to `12rem`, then scrolls.
5. **Pending reply.** While busy the log ends with an assistant bubble (hidden mark, «Asistente») whose
   body is `role="status"`: three dots (`aria-hidden`, a bob animation only under `prefers-reduced-
   motion: no-preference` with `--duration-pulse` and `--ease-in-out`) and «Estoy preparando una
   respuesta…» in `.sr-only`. The question stays in the composer until the answer arrives, as today
   (product owner, Q4).
6. **Messages.** Assistant answers: a carved well (`surface-card`, `--shadow-carved`) under a line
   with the compact mark (`Mark` in an `aria-hidden` wrapper) and «Asistente». Member messages: the
   only solid colour (`action-primary` with `on-action`), right-aligned, with a `.sr-only` «Tú»
   (INVENTARIO §6c: the visible «Tú» goes, the name stays for screen readers). Text keeps
   `white-space: pre-wrap` and `overflow-wrap: anywhere`; the range line stays as today.
7. **Facts and sources.** «Calculado por el servidor» over a carved block of compact `Stat`s (label,
   value in Fraunces with tabular figures) in a grid that wraps at 390 px. The value is the whole
   `formatFigure` text («8 sesiones», «1.234,5 kcal»), one text node, because the pinned tests find
   it whole (Q5, deviation). Sources are static `Chip`s with an icon (dumbbell for Entreno, utensils
   for Nutrición) in the same `Fuentes` group.
8. **Proposal card** (D13, DESIGN «Assistant»). A raised `Card` section «Acción propuesta» with the
   «Propuesta» eyebrow in `attention-text`, the Fraunces h3, a carved list (`Card as="ul"`) of
   `ListRow`s (meal: name and «150 g»; routine: the name line, then exercise and «3 series, 8
   repeticiones»), «Sin identificar: …» as a caution `Callout`, and the actions in a div: `ButtonLink`
   primary «Revisar», `Button` secondary «Descartar»/«Descartando…». A resolved card shows a `Badge`
   «Guardada»/«Descartada» in its `role="status"` line. Eyebrow, title and entries reach 4.5:1 on
   the background behind them (raised card, carved list) in both themes. Its `ConfirmDialog` is
   rendered through
   `createPortal` into `document.body`, outside the live log, so it is announced once (T05 advisory);
   focus still returns to Descartar.
9. **Conversations.** A carved list (`Card as="ul"`) of `ListRow`s in the new button mode: the row
   button selects (its first span is the title, the date is the detail, `aria-current` on the
   selected one, raised), and a quiet `IconButton` «Eliminar» (trash) with the title as its
   `aria-describedby` description (product owner, Q2). «Aún no hay conversaciones.» stays. Below
   768 px the list is its own view (mockup): «Conversaciones» opens it (`aria-expanded`, `aria-controls`, focus to
   «Volver»), «Volver», choosing a row or «Nueva conversación» return to the chat (focus to
   «Conversaciones»); `data-view` on the layout drives the CSS. From 768 px both panes show, the list
   in its own scrolling well (product owner, Q1; Q3).
10. **Other states.** Loading keeps «Cargando Asistente…» (`role="status"`; skeletons are T14). Error:
    error `Callout` (alert) with the message and secondary «Reintentar». Off: carved `Card` with
    «Asistente desactivado» and its text, composer disabled. Empty chat: large mark, Fraunces h2
    «¿En qué puedo ayudarte?», the existing text. Degraded: caution `Callout` (alert, title the
    server's message) with secondary «Reintentar» above the composer. Notices: error `Callout` (alert,
    title only, so the 404 text stays the whole alert text).
11. **Shared layer** (`app/ui`): `ListRow` gains `onSelect` and `disabled` (button mode, variant
    `button`, the title and detail spans directly in the button; `selected` raises it; an `action`
    sits beside it); `IconButton` gains the `primary` variant (`action-primary` fill, `on-action`
    icon, raised); `Textarea` gains `hideLabel` (the label in `.sr-only`) and `counter` («N/max»
    inside the box, its id merged into the field's `aria-describedby` after the caller's), and a
    growing field starts at
    `--control-height-lg`. Catalog specimens for the new variants and states; no new export, so the
    `ui-catalog` table only follows the variant arrays.
12. **Stylesheet.** `assistant.css` rewritten one declaration per line (D06), lock-clean (no
    `button`/`textarea`/`a` selector, no `.ui-*` selector, no control token): layout, wells, bubbles,
    the dots and the mobile views only; text in `text-*`, `on-action` or `attention-text`; nothing on
    `surface-sunken`; no fixed width over 390 px; no horizontal scroll. At 390 px the head row (44 px
    button, title, 44 px button), the composer (field and the 44 px send button) and the card actions
    fit or wrap; every pressed control is a shared one of at least 44 px. The dead
    `.assistant-action-controls a` rules go with their 44 px entry in `nav.test.tsx`.
13. **Lock.** The four T11 entries leave in phase chat. None added.
14. **Concept** `concept-04.html` (screen `asistente`), generated like concept-02/03 from mockup 05 on
    the app's tokens and scale, with the gates' side and bottom navigation, theme switch and state
    picker; states `conversacion`, `conversaciones`, `empty`, `loading`, `error`, `respondiendo`,
    `degradado`, `descartar`, `saved`, `off`; the mockup's example data. Manifest deviations, each
    naming DESIGN.md: the acceptance line first; the h1 stays above both panes and the mobile list
    shows h2 «Conversaciones» under it; «Nueva conversación» is one round button in the head (no
    «Nueva» text button); trash buttons named «Eliminar» with the title as description; fact values
    with their unit as one text; no day separators (messages carry no date); entry quantities as the
    app writes them; the range «del … al …»; the question stays in the composer while pending; the
    off, loading, error, descartar and saved panels the mockup lacks.
15. **fitos-docs finding** (after the plan closes, before implementation, non-blocking): (a) the
    DESIGN.md generatedConcepts line for `nature-overhaul/concept-04.html`; (b) «Assistant»: the
    deviations of decision 14 that touch DESIGN (facts unit, trash name, one «Nueva conversación»).

### New tests

- `ai-chat.test.tsx` (frozen): `the_chat_opens_and_stays_at_the_latest_message`. The log's
  `scrollHeight` stub grows with its content (100 px per child) and `scrollTop` is reset to 0 before
  each step, so every step must scroll again: opening a thirty-message conversation → 3000 and the
  thirtieth message is the last article; sending → the last item is the `status` with three
  `aria-hidden` dots and the `.sr-only` text, `scrollTop` = the new, larger height; the reply → the
  status is gone, the reply is the last article, `scrollTop` = the new height; switching to a
  second conversation → its height; opening the mobile list view («Conversaciones») and coming back
  with «Volver» → the end again. The log is the scroller in `assistant.css` (flex 1, min-height 0, overflow-y auto).
  `enter_sends_and_shift_enter_adds_a_line`: the composer's textarea has `rows` 1 and `ui.css` starts
  the growing field at `min-height: var(--control-height-lg)` and caps it at `max-height: 12rem` with
  `overflow-y: auto`; with a `scrollHeight` stub of 22 px per line, Enter sends «Hola» once; Shift
  +Enter is not prevented and sends nothing; the two lines are kept, the height is 44px, and the next
  Enter sends them with the line break; after the send clears the text the height is back to 22px;
  Enter with `isComposing` or `keyCode 229`, on an empty or blank field and while a reply is pending
  sends nothing (request bodies checked).
- `ai-chat.test.tsx` (owned): `the_proposal_card_is_legible_in_dark` (tokens, scale, ui and
  assistant CSS injected, light and dark; the card is a raised `ui-card`; for the eyebrow, the title
  and each entry's title and value, the nearest ancestor with a non-transparent background is found
  — the raised card for eyebrow and title, the carved list for the entries — asserted not
  transparent, and the text reaches 4.5:1 on it); `the_log_is_reachable_from_the_keyboard` (the log
  has role log, the name «Asistente», `tabIndex` 0, and `assistant.css` draws a `focus-ring` outline
  on `.assistant-log:focus-visible`); `the_discard_dialog_stays_out_of_the_live_log` (Messages with a
  pending proposal: the dialog has no `[aria-live]`/`role=log` ancestor, focus returns to Descartar).
- `ai-assistant.test.tsx` (owned): `the_conversation_list_is_its_own_view_on_mobile` (toggle names,
  `aria-expanded`, `data-view`, focus moves, choosing a row returns to the chat; the CSS hides the
  other pane only below 768 px).
- `ai-design.test.tsx` (new, owned): `asistente_follows_the_v3_recipes` (DSN-029 contribution: a
  conversation with facts, sources, a pending proposal and a degraded reply renders answers as carved
  wells with the hidden mark, member messages in `action-primary`/`on-action`, facts as compact
  `ui-stat`s, sources as static `ui-chip`s, the proposal as a raised `ui-card` with one primary action,
  the composer as a `ui-textarea` with its counter and a primary `ui-icon-button` «Enviar», every
  button and link a shared control; `assistant.css` colours text only with text roles, `on-action` or
  `attention-text`, puts nothing on `surface-sunken`, has no sideways scroll, no literal z-index, no
  `.ui-` selector and no fixed `width`/`min-width` over 390 px, and animates only under no-preference;
  the member bubble's `on-action` text on `action-primary`, at body size and weight, reaches 4.5:1 in
  light and dark, measured against its own computed background).
- `ai-design.test.tsx` (owned): `the_chat_fills_the_screen_between_the_shell_bars` (the screen has
  `shell-fill`; `shell.css` has the fill-mode rules of decision 2; `assistant.css` has no viewport
  unit, no `env(safe-area-…)` and no `64px`, so the offsets live only in `shell.css`; rendered in the
  Shell, the section is the `.shell-fill` inside `main.shell-content`).
- `ui.test.tsx` (owned): `a_list_row_can_select_with_a_button`, `a_textarea_can_hide_its_label_and_count`.
- `design-gates.test.ts`: frozen NAV-049 test gains the `asistente` states, copy and structure.
- `consistency.test.ts`: the four T11 entries removed.

### Pinned assertions that change (forced as stated; names and other assertions stay)

1. `nav.test.tsx` `the_interactive_controls_reach_44_px`: the entry `[assistant.css,
   [".assistant-action-controls a"]]` and its `textLinks` member are removed; `assistant.css` joins the
   sheets that style no `a`, `button` or `select` (the T09/T10 block), and `.ui-list-row-button` joins
   the shared selectors whose `min-height` is `var(--control-height)` (with `.ui-button`,
   `.ui-control`, `.ui-icon-button`, which the chat also uses). Forced by the lock (Revisar becomes a
   `ButtonLink`; the descendant rule with padding outranks `.ui-button`) and the dead-CSS rule.

## Impact and regression

Only the Asistente route and the catalog change visibly (the shell's fill mode applies only to a
screen that carries `shell-fill`); `ListRow`, `IconButton` and `Textarea` gain
opt-in props (existing callers unchanged; the catalog's growing textarea starts at one line).
Implementation runs `implement … --full-suite` (the task touches `app/ui` and `ui.css`); locally only
the touched test files, `npx tsc --noEmit` and a production build (no `next start`: screens are checked
by hand at delivery), and it shows only the new tests failing against the base files. Regression: AIA-001–AIA-045 web tests, NAV-048 (one h1), NAV-R01 top bar,
DSN-R04 lock, DSN-003/DSN-006, the catalog.

## Phase ui-pieces

`ListRow` button mode, `IconButton` primary, `Textarea` `hideLabel`/`counter`/one-line growth
(decision 11) in `Card.tsx`, `Field.tsx`, `variants.ts`, `ui.css`; catalog specimens; owned ui tests.

## Phase chat

`Assistant.tsx`, `Messages.tsx`, `Conversations.tsx`, new `Composer.tsx`, `page.tsx`, `assistant.css`,
the fill mode in `shell.css` (decisions 1–13); the two frozen AIA tests and the owned chat, list and design tests; the nav.test.tsx
revision; the four lock entries removed.

## Phase concept

`concept-04.html` and its manifest entry (decision 14). `the_overhaul_concepts_meet_the_design_gates`
adds `asistente` to `STATES` and checks per panel one h1 «Asistente»; the copy of each state
(conversacion: «Calculado por el servidor», «Propuesta», «Registrar comida», «Sin identificar»,
«Revisar», «Descartar», «0/2000»; conversaciones: «Conversaciones», «Volver», a carved list with one
raised selected row and «Eliminar» buttons; empty: «¿En qué puedo ayudarte?», «Pregunta por tus
entrenos o tu nutrición.»; loading:
«Cargando Asistente…» in a status; error: the generic message and «Reintentar» in an alert;
respondiendo: a status «Estoy preparando una respuesta…»; degradado: an alert with «Reintentar»;
descartar: a dialog «¿Descartar esta propuesta?» with «Cancelar» and «Descartar»; saved: «Guardada»,
«Descartada»; off: «Asistente desactivado» with a disabled textarea); the composer of every chat panel
(all but loading, error and conversaciones) has a `textarea` labelled «Tu mensaje» and a button named
«Enviar»; the acceptance line, and deviation entries found by pattern for the product owner's and
orchestrator's answers (trash «Eliminar» with the title as description, one «Nueva conversación»
button, fact value and unit as one text, no day separators, the question kept in the composer while
pending).
