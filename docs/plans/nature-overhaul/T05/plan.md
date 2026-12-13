# Plan T05 (fitos-web): one Dialog on native dialog and the migration of every sheet and confirmation

Proposal `nature-overhaul` (frozen), base `6ae5f14` (develop with web T01–T04 integrated). Cases:
DSN-012, DSN-013 and DSN-014 (DSN-R06) and AIA-045 (AIA-R10, only its Descartar clause; the rest of
AIA-R10 is T11). Sources: DESIGN.md v3.0 («Dialogs and sheets», «Depth system», «Motion», «Layers,
sizes and icons», «Buttons», «Feedback», «Responsive Baseline», «Accessibility Baseline»),
decisions D05, D06, D15 and D22, INVENTARIO.md §5 (sheets and dialogs) and §6c (the
`window.confirm` of `Messages.tsx` is Descartar propuesta), DECISIONES.md decisions 5 and 16, the
T04 plan (component rules and the exceptions list) and mockups 04 v2 (goal sheet) and 05 (chat).

No persisted data, contract or backend change (`changes_data: false` in every phase). No Recharts,
no Stitch. The running Docker stack is not touched. No prototype was built for this plan; the only
checks run were reads of the code and tests and of jsdom's `HTMLDialogElement` (no `showModal`).

## Audit (base 6ae5f14)

- **Dialog surfaces.** INVENTARIO §5 lists ≈18 files. At the base they are: nine native
  `<dialog>`s with a hand-written `showModal`/`open` fallback, Escape handling and a Tab focus trap
  (`assistant/DeleteSheet`, `community/Sheet` — used by `BlockSheet`, `ReportSheet` and by
  `community/Friends.tsx` for «Quitar a @x» —, `exercises/ExerciseDeleteDialog`,
  `history/ConfirmDelete`, `hoy/StreakSheet`, `progress/ConfirmMeasurementDelete`,
  `progress/MeasurementSheet`, `progress/TargetSheet`, `routines/ExercisePicker`,
  `routines/RoutineDeleteDialog`, `sessions/DiscardSession` (no trap), `sessions/DraftSheet`, and
  the inline discard dialog of `routines/RoutineEditor.tsx`); five `div role="dialog"` overlays
  (`nutrition/EntrySheet`, `RecipeLogSheet`, `ScanSheet` with document-level key listeners and
  traps, `routines/ExerciseSheet`, and the time zone confirmation of `account/ProfileForm.tsx`);
  and one `window.confirm('¿Descartar esta propuesta?')` in `assistant/Messages.tsx` (`ActionCard`).
  T04's exceptions list gives the eighteen sheet and confirmation files to T05 completely (their
  buttons and fields too); `Messages.tsx` (T11), `RoutineEditor.tsx` (T10), `ProfileForm.tsx` and
  `Friends.tsx` (T13, T12) stay their screens' exceptions, and T05 replaces only their dialog.
- **jsdom.** `HTMLDialogElement` exists without `showModal` or `close`, so every test runs the
  `open`-attribute fallback; jsdom moves no focus on Tab.
- **What existing tests pin** (names unchanged, assertions kept):
  - Tab wrapping inside an open dialog in jsdom: `com.test.tsx` (`assertModal`, Bloquear and
    Reportar), `draft-start.test.tsx`, `rtn-lifecycle.test.tsx`, `routine-a11y.test.tsx` (picker:
    Tab from the last row to «Cerrar» and back), `profile.test.tsx` (confirm → Cancelar).
  - Initial focus: Cancelar in the delete confirmations, `BlockSheet` and Quitar; the select
    «Motivo del reporte» in Reportar; «Continuar» in the draft sheet; «Seguir registrando» in the
    session discard; «Seguir editando» in the routine editor's discard; «Confirmar y guardar» in the
    time zone confirmation; the weight field in the measurement sheet; the search in the picker;
    the sessions field in the target sheet; «Cerrar» in the streak and scanner sheets; Cancelar in
    the nutrition entry and recipe sheets.
  - Focus return to an explicit opener even when it was disabled and blurred
    (`draft-start.test.tsx`), and to the activating control after Escape or Cancelar.
  - `screen.getByText('Continuar')`, `getByText('Cancelar')` and `getByText('Confirmar y guardar')`
    compared with `document.activeElement`: the text must be the button's own text, while T04's
    `Button` wraps it in a `.ui-button-label` span.
  - `getByRole('alertdialog')` for the routine and exercise delete confirmations, `getByRole
    ('dialog')` for all others; `dialog.tagName === 'DIALOG'` and `aria-modal="true"` (com);
    `dialog.querySelector('button:last-of-type')` is the confirming button (`his.test.ts`,
    `his.test.tsx`, `session-detail.test.tsx`); the recipe sheet is named «Registrar receta» while
    its heading reads «Registrar <receta>».
  - «Confirmar descarte» and «Seguir registrando» (and the «Descartar sesión» opener) have no class
    matching `/primary/` (`ses.test.tsx`, `car.test.tsx`).
  - `the_delete_confirm_button_text_is_legible_in_both_themes` (`rtn-lifecycle`) injects only
    `tokens.css` and `routines.css`, renders `RoutineDeleteDialog` inside `section.routines` and
    reads the computed colours of «Eliminar rutina»: today `.routines button` and the
    `.routine-danger` rules give them, so the dialog must stay in the DOM where it is mounted.
  - CSS reads of dialog classes in stylesheets owned by later tasks: `com.test.tsx` reads
    `.community-sheet::backdrop`, `.community-sheet` (max-height, the mobile bottom position) and
    `.community-sheet h3` in `community.css` (D05: emitted while those tests stand); `rtn.test.tsx`
    and `exc.test.tsx` read `.exercise-picker` (height, mobile overscroll), the mobile
    `.exercise-sheet` and `.exercise-picker .picker-create` in `routines.css`; `off.test.tsx` reads
    `.nutrition-dialog` in `nutrition.css`; `nav.test.tsx` reads the group `.shell-content
    [role=alert] a, .body-dialog a, .shell-content section > a` in `shell.css`.
  - One DOM class: `bdy.test.tsx` `the_add_sheet_is_quick_to_fill` asserts
    `dialog.className` contains `body-sheet` (Decision 11).
  - `ai-actions.test.tsx` `saving_accepts_and_discarding_writes_nothing` (pinned by AIA-032) stubs
    `window.confirm` to discard (Decision 12).
  - The exercise creation sheet's kind choice is a pair of real radios (`getByRole('radio')`,
    `.checked`, `exc.test.tsx`), and no radio when the kind is fixed.
  - Off-screen texts and roles of every sheet (labels, alerts, statuses, button names) as asserted
    by `bdy`, `trp`, `nut-entries`, `rec-recipes`, `off`, `exc`, `rtn`, `nav.test.ts`, `com`,
    `ai-assistant`, `his`, `session-detail`, `ses`, `car`, `draft-start`, `routine-editor`, `profile`.
- **Area styles that reach shared controls.** Area stylesheets style controls by descendant type
  selectors (`.routines button`, `.community-screen button`, `.sessions …`, `.week-summary
  :is(a,button)`, …); they will also reach the shared controls inside a dialog mounted in those
  screens until each screen's task removes them (T07–T13). Area rules that target only a dialog
  surface (`.streak-sheet`, `.body-dialog`, `.target-sheet`, `.draft-sheet`, `.routine-discard`,
  `.routine-delete`, `.exercise-sheet`, `.history-confirm::backdrop`, `.assistant-delete::backdrop`,
  `.account .account-overlay`, `.account [role="dialog"]`, …) select nothing once the dialogs move.

## Decisions

1. **One Dialog family in `app/ui/Dialog.tsx` (DSN-R06, D05).** Three exports on one internal
   implementation, mounted while shown (`{open && <ConfirmDialog …/>}`, as every caller already does):
   - `Dialog` — props `title` (the `h2`, which names the dialog through `aria-labelledby`), optional
     `label` (an `aria-label` used instead, for the recipe sheet), `description` (a paragraph linked
     with `aria-describedby`), `children` (the body), `actions` (the footer buttons, primary last in
     DOM order), `busy`, `opener`, `onClose`, `alert` (`role="alertdialog"`) and `closeLabel`
     (an optional tertiary `Button` in the header, used by the exercise picker's «Cerrar»).
   - `ConfirmDialog` — `title`, the consequence as `children` (the description), `confirmLabel`,
     `onConfirm`, `tone` (`danger` default, or `primary` for a confirmation that is not
     destructive), `cancelLabel` (default «Cancelar»), `onCancel`, `busy` (both buttons disabled,
     as today), `error` (an error `Callout` with `alert`), `canConfirm` (false hides the confirming
     button, for the expired-session case), `focus` (`cancel` default, or `confirm`), `alert` and
     `opener`. DOM order Cancel, Confirm, so the confirming button is the last button.
     `CONFIRM_TONES = ["danger", "primary"]` joins `variants.ts`.
   - `Sheet` — `Dialog` for forms and pickers with an optional `onSubmit`: the body and the actions
     are then a `<form noValidate>`, so Enter and a submit `Button` submit it.
   Root classes: `ui-dialog` (+ `ui-confirm-dialog ui-confirm-dialog--<tone>` or `ui-sheet`), no
   `className` or `style` prop (T04 rule). The element is a `<dialog aria-modal="true">` rendered
   **in place** (no portal): the browser's top layer paints it above everything without a z-index,
   and the pinned contrast test needs it inside `section.routines` (Audit).
2. **Opening, focus and closing.**
   - On mount (layout effect): the opener is the `opener` prop or, if absent or null, the element
     focused at that moment; then `showModal()` when the element has it, else the `open` attribute
     (jsdom); then focus moves to the element marked `data-autofocus` inside it, else the first
     focusable control, else the dialog itself (`tabIndex=-1`).
   - Escape (keydown on the dialog, and the native `cancel` event, both prevented) closes it
     through `onClose` unless `busy`; the key event stops there, so a dialog nested in another
     (the creation sheet inside the picker) closes alone.
   - **Backdrop**: the `<dialog>` has no padding and holds a `.ui-dialog-surface`; a press whose
     pointer went down and came up on the dialog element itself (the `::backdrop` area) closes it
     unless `busy`; a drag that starts inside the surface does not.
   - A native `close` that the component did not start (a browser closing a modal after repeated
     Escape) calls `onClose`, or reopens the modal while `busy`.
   - On unmount: `close()` (or removing `open`), then focus returns to the opener if it is still
     connected and focus is inside the dialog or on the body (a caller that already moved focus
     elsewhere, like the scanner's typed-code field, keeps it).
   - **Tab**: only in the `open` fallback (no `showModal`), Tab on the last focusable control moves
     to the first and Shift+Tab on the first to the last, skipping controls inside `[inert]` and
     inside a nested open dialog. With `showModal` the page behind is inert and the browser keeps
     focus in the dialog, so there is no manual trap (DESIGN.md «No manual focus trap»); the
     fallback stands in for that modality where the browser API is missing (jsdom), which the
     pinned Tab tests and DSN-012 («focus … stays inside», jsdom) need.
   - While `busy` the dialog carries `aria-busy="true"`.
3. **Look and layout (DESIGN.md «Dialogs and sheets», «Responsive Baseline»).** In `ui.css`, one
   declaration per line, only tokens: the surface is raised (`surface-raised`, `--shadow-raised`,
   `text-primary`) and scrolls inside (`max-height` from `100dvh`); the title is Fraunces at
   `--text-h2` with `overflow-wrap: anywhere`; the body is a grid with `--space-md` gaps; the
   backdrop is `--scrim`. Below 768 px: a full-width bottom sheet (`position: fixed; inset: auto 0
   0 0`), top corners `--radius-2xl`, a carved-small grab handle (decorative), safe-area bottom
   padding, actions in a full-width column with the primary first (`column-reverse`, so the DOM
   and Tab order stay Cancel then Confirm). From 768 px: centered (`margin: auto`), radius `xl`,
   width `min(28rem | 32rem | 36rem, 100% − 2 × --space-lg)` for confirm, dialog and sheet, actions
   in a row ending with the primary. Entry under `prefers-reduced-motion: no-preference` only:
   the surface rises (mobile) or fades in (desktop) with `--duration-medium` and `--ease-out`.
4. **Button label as its own text (T04 component).** `Button` and `ButtonLink` render the optional
   icon span, then their children directly, then the busy `Spinner`; `.ui-button-label` goes away
   (the button is already `inline-flex`; its `gap` moves onto it). Busy keeps the width by making
   the text transparent and hiding the icon, with the spinner in the variant's text colour. This
   keeps `getByText` returning the `<button>` as it does for the raw buttons it replaces; names,
   classes and the T04 tests do not change.
5. **RadioGroup (new component, DESIGN.md rule «if a variant is missing, it is added to app/ui»).**
   The exercise creation sheet needs a two-option choice with real radios. `RadioGroup` renders a
   `fieldset` (`ui-radio-group`) with the `label` as its `legend`, one 44 px `label` per option
   wrapping a native `<input type="radio">` drawn as a carved-small circle with a 1 px
   `border-strong` outline and an `action-primary` dot when checked, an optional `hint` linked to the
   group, and `disabled`. Props `label`, `name`, `options` (value, label), `value`, `onChange`,
   `hint`, `disabled`. T10 reuses it for the routine kind.
6. **Field forwards a ref and keeps a caller's `aria-invalid`.** `Field` and `Select` accept `ref`
   (React 19 ref as a prop) so the picker can refocus its search after the creation sheet closes
   and the creation sheet can focus its name on an empty submit; `FieldFrame` sets `aria-invalid`
   only when it shows an error, so a caller may still mark the name invalid while a duplicate
   callout explains why.
7. **Catalog (DSN-R05).** `/app/design` gets a specimen per new export in both panels: `Dialog`,
   `ConfirmDialog` (one opener per tone) and `Sheet` (a field and its actions) opened from a
   secondary `Button` («Abrir …»), and `RadioGroup` enabled and disabled. Specimen texts name the
   component, variant and state, never member data. In `ui-catalog.test.tsx` each new export gets
   its row; rows of the dialog family carry the openers the test clicks in each panel before
   checking the root and variant classes (`ui-dialog`, `ui-confirm-dialog--danger|primary`,
   `ui-sheet`); `RadioGroup` has the disabled state.
8. **Confirmations on ConfirmDialog (copy unchanged).** Each keeps its title, consequence, button
   names, role and initial focus (Audit), and its current props, so callers do not change:
   - `assistant/DeleteSheet`: «¿Eliminar conversación?», danger «Eliminar», opener `restoreFocusTo`.
   - `assistant/Messages` (`ActionCard`, AIA-045, D15): Descartar opens a ConfirmDialog titled
     «¿Descartar esta propuesta?» with danger «Descartar» and Cancelar, without a consequence line
     (no new copy is invented), opener the Descartar button (a ref, because a click does not focus
     a button in every browser); confirming closes it and runs the existing discard flow
     («Descartando…», then «Descartada»); `window.confirm` is gone. The card's own button stays as
     it is (T11).
   - `community/BlockSheet`: «Bloquear a @x», the existing paragraph, danger «Bloquear», Cancelar
     focused; `community/Friends.tsx` «Quitar a @x» the same with danger «Quitar amigo» (its
     other controls stay for T12).
   - `exercises/ExerciseDeleteDialog`, `routines/RoutineDeleteDialog`: `alert` (alertdialog),
     danger confirm with today's labels, failure as the error callout.
   - `history/ConfirmDelete`, `progress/ConfirmMeasurementDelete`: danger confirm with the busy and
     retry labels of today; the error (with «Iniciar sesión» on 401) in the error callout;
     `canConfirm={false}` on 401.
   - `routines/RoutineEditor`: «¿Descartar los cambios?», danger «Descartar», cancel «Seguir
     editando» focused, opener the guarded link or button; the guard logic is unchanged.
   - `sessions/DiscardSession`: «¿Descartar esta sesión?», danger «Confirmar descarte», cancel
     «Seguir registrando» focused; its opener «Descartar sesión» becomes a danger `Button`.
   - `account/ProfileForm`: «Cambiar zona horaria» with the warning as consequence, `tone="primary"`
     «Confirmar y guardar» focused (`focus="confirm"`) and Cancelar; the overlay is gone.
9. **Sheets and dialogs on Sheet or Dialog (copy unchanged).** Controls become `Button`, `Field`,
   `Select`, `Textarea`, `NumberField`, `RadioGroup`, `Badge` and `Callout`; texts, labels, roles,
   initial focus and props stay:
   - `community/ReportSheet` → `Sheet` titled «Reportar a @x», `Select` «Motivo» named «Motivo del
     reporte» (focused), `Textarea` «Nota (opcional)» named «Nota del reporte» with the live counter,
     primary «Enviar reporte», Cancelar, and the done state with «Cerrar». `community/Sheet.tsx` is
     deleted (its three users are migrated).
   - `hoy/StreakSheet` → `Dialog` «Racha semanal», the same `dl` (layout class `streak-figures`)
     and paragraph, «Cerrar» focused.
   - `nutrition/EntrySheet` → `Sheet` «Editar <name>» with `NumberField` «Cantidad (<unit>)»,
     `Select` «Comida», primary «Guardar», Cancelar focused; `RecipeLogSheet` → `Sheet` titled
     «Registrar <receta>» with `label` «Registrar receta», `NumberField` «Raciones» with its error,
     `Select` «Comida», the preview line, primary «Guardar en el día», Cancelar focused;
     `ScanSheet` → `Sheet` «Escanear código de barras» with the video, the hint, the typed-code
     form (`Field` «Escribir código», `Button` «Buscar código») and «Cerrar» focused; the camera
     and decoding logic is untouched, and the backdrop now closes it (DSN-R06; the reticle,
     starting indicator and in-sheet failure of OFF-R10 are T08).
   - `progress/MeasurementSheet` → `Sheet` with `onSubmit`, `Field`s «Peso (<unit>)» (decimal
     keyboard, focused), «Cintura (cm), opcional», «Fecha» (`type="date"`, `max`) and «Nota,
     opcional», errors through each field, the form error as a callout, primary «Guardar»;
     `TargetSheet` → `Sheet` with `onSubmit`, description «El cambio se aplica…», `Field` «Sesiones
     por semana» (`inputMode="numeric"`, focused) with the 1–14 error, the server error as a
     callout, primary «Guardar»/«Reintentar» disabled while invalid or busy.
   - `routines/ExercisePicker` → `Sheet` titled «Añadir ejercicio» / «Elegir ejercicio de cardio»
     with `closeLabel` «Cerrar», the cardio note and «Crear ejercicio de cardio» before the search
     `Field` (focused), the rows as `li.picker-row` with a `Button` and a neutral `Badge`
     («Propio»/«Catálogo»), the create `Button`, the load error as a callout with «Volver a
     cargar»; its content is `inert` while the creation sheet is open, and that sheet is a nested
     `Sheet`. `routines/ExerciseSheet` → `Sheet` «Crear ejercicio»/«Editar ejercicio» with the
     name `Field` (hint, error, focused), the duplicate, archived, catalog, invalid and failure
     messages as callouts (with «Usar este ejercicio» and «Reintentar»), the kind as `RadioGroup`
     «Tipo» or the fixed-kind line, the two `Select`s, primary submit and Cancelar.
   - `sessions/DraftSheet` → `Dialog` «Ya tienes una sesión en curso» whose body stacks wide
     buttons in today's order (primary «Continuar», «Descartar y empezar», tertiary «Cancelar»; on
     the second step the danger «Confirmar descarte y empezar» and «Volver»), so «Continuar» is
     still the first control and «Cancelar» the last.
10. **Retired dialog styles (D06 for the edited CSS).** Rules whose every selector names a dialog
    surface that no element carries any more, or its backdrop or overlay, are deleted from
    `assistant.css`, `hoy.css`, `progress/body.css`, `progress/progress.css`, `routines.css`,
    `sessions.css`, `history.css` and `account.css`, unless a test reads them; grouped rules that
    also style live screen elements stay untouched (their dead selector is harmless and the
    screen's task rewrites them). `hoy.css` gets the `streak-figures` layout (one declaration per
    line). `community.css`, `nutrition.css` and the rules of `routines.css` and `shell.css` that
    tests read are left as they are (Audit; D05). Expected deletions: `.assistant-delete::backdrop`;
    the `.streak-sheet` surface, backdrop and button rules; the `.body-dialog` surface, backdrop,
    form, heading, input, invalid, button, danger and actions rules and the mobile
    `.body-dialog.body-sheet` and `.body-dialog-actions button`; the `.target-sheet` surface,
    backdrop, form, label, input and invalid rules; `.exercise-picker::backdrop,
    .routine-discard::backdrop`, `.routine-discard`, `.routine-delete`, the `.routines
    .routine-delete …` danger rule, `.exercise-picker .routine-list button`, the base and desktop
    `.exercise-sheet`, `.exercise-sheet select` and `.exercise-sheet fieldset`; the `.draft-sheet`
    surface, backdrop and button rules; `.history-confirm::backdrop` (and the `.history-danger`
    rule if it styles only that button); `.account .account-overlay` and `.account
    [role="dialog"]`. The full suite decides: a rule a test needs stays.
11. **`body-sheet` in `the_add_sheet_is_quick_to_fill` (decided by the product owner on
    2026-12-13, plan review Q1a).** The measurement sheet's `<dialog>` is now the shared `Sheet`,
    which takes no class from screens (T04), so its class is `ui-dialog ui-sheet` and cannot contain
    `body-sheet`. The assertion pins that this sheet is the bottom-sheet variant; every dialog is
    now a bottom sheet below 768 px (DSN-R06). `expect(dialog.className).toContain('body-sheet')`
    becomes `expect(dialog.className).toContain('ui-sheet')`; the test keeps its name and the rest
    of its body. No `className` escape hatch is added to `Sheet` and no screen class is built into
    `app/ui`.
12. **The discard step of `saving_accepts_and_discarding_writes_nothing` (AIA-032; confirmed by
    the product owner on 2026-12-13, plan review Q1b).** The change is forced by the frozen AIA-045
    (`window.confirm` is never called), so the stub `vi.stubGlobal('confirm', …)` can no longer
    discard. The test keeps its name and every assertion and confirms in the dialog instead: after
    the card's Descartar it takes the dialog named «¿Descartar esta propuesta?» and presses the
    «Descartar» button found with `within(dialog)` (the card has its own Descartar), then checks the
    discard call, one creation and no Revisar link, as now. The leftover stub is removed.
13. **The dialog lock (DSN-013).** In `tests/consistency.test.ts`, a second pure check over parsed
    files (the TypeScript AST of each source), with no exceptions list. In every `.ts`/`.tsx`
    outside `app/ui` each of these is a violation:
    - a JSX `dialog` element, or `createElement("dialog")`;
    - a dialog role written any way: a `role` attribute whose initializer contains a `dialog` or
      `alertdialog` string anywhere — a plain string, `{'dialog'}`, a template, or a branch of a
      conditional or logical expression such as `{open ? 'dialog' : undefined}` (every string
      literal inside the initializer is read, as `literalClasses` does for `className`) — and a
      `setAttribute('role', …)` call whose second argument contains such a string;
    - an `aria-modal` attribute (JSX, whatever its value) or a `setAttribute('aria-modal', …)` call,
      so an overlay marked modal without a dialog role is caught too;
    - a call of `showModal` (any `….showModal(…)`);
    - a focus trap: a comparison (`===`, `==`, `!==`, `!=`) between a `.key` or `.code` property
      access and the string `Tab`, in either order, and a `case 'Tab':` clause (of a switch on
      anything);
    - any read of `confirm` from `window`, `globalThis` or `self`, called or not: a property access
      (`window.confirm`, so `const ask = window.confirm; ask()` is caught at the read), an element
      access with the string `confirm` (`window['confirm']`), and a destructuring of `confirm` from
      one of them (`const { confirm } = window`, also renamed `{ confirm: ask }`);
    - a bare `confirm(…)` call in a file that declares no `confirm` of its own (`BlockSheet` and
      `DiscardSession` name their confirming handler `function confirm()`; a locally declared
      function, variable or parameter of that name is not the browser's). Because every read of the
      browser's `confirm` is flagged by the rule above, a local alias such as `const confirm =
      window.confirm` cannot hide behind this exemption.
    In every stylesheet outside
    `app/ui`, a selector with `::backdrop`, the `dialog` type or a `[role=dialog|alertdialog]`
    attribute is a violation, except `community/community.css: .community-sheet::backdrop`,
    allowed by name because `com.test.tsx` reads it (D05). A table maps each sheet and confirmation
    of INVENTARIO §5 (and §6c) to the component it must open through: `assistant/DeleteSheet`,
    `assistant/Messages`, `community/BlockSheet`, `community/Friends`,
    `exercises/ExerciseDeleteDialog`, `history/ConfirmDelete`, `progress/ConfirmMeasurementDelete`,
    `routines/RoutineDeleteDialog`, `routines/RoutineEditor`, `sessions/DiscardSession` and
    `account/ProfileForm` → `ConfirmDialog`; `community/ReportSheet`, `nutrition/EntrySheet`,
    `nutrition/RecipeLogSheet`, `nutrition/ScanSheet`, `progress/MeasurementSheet`,
    `progress/TargetSheet`, `routines/ExercisePicker` and `routines/ExerciseSheet` → `Sheet`;
    `hoy/StreakSheet` and `sessions/DraftSheet` → `Dialog`. Paths stay relative to `app/` and become
    file paths only inside helper calls (T01 guard, T04 convention).
14. **The exceptions list (DSN-008).** The eighteen T05 entries are deleted (with
    `community/Sheet.tsx` gone, its entry would otherwise be «missing»). Any other entry that the
    migration leaves without violations (an area stylesheet whose only offence was a dialog
    class or backdrop) is deleted too, since a stale entry fails; the exact set is what the check
    reports at the tested commit and is explained in the implementation record. Expected: 103 − 18
    = 85 entries, fewer if a stylesheet empties.

## Impact and regression

- New: `app/ui/Dialog.tsx`, `app/ui/RadioGroup.tsx`, `tests/ui-dialog.test.tsx`. Changed: `app/ui`
  (`Button.tsx`, `Field.tsx`, `variants.ts`, `index.ts`, `ui.css`), the catalog, the twenty migrated
  files, eight area stylesheets, five tests (`ui.test.tsx`, `ui-catalog.test.tsx`, `ai-chat.test.tsx`
  new case, `consistency.test.ts`, and the two adapted lines of Decisions 11 and 12). Deleted:
  `app/community/Sheet.tsx`.
- No pinned test name changes; the only pinned assertions touched are Decisions 11 and 12. Every
  other existing test passes unchanged: the dialog roles, names, initial focus, Tab wrapping in
  jsdom, Escape, focus return, texts, button names and orders the Audit lists are kept.
- Behaviour visible to members: one look for every dialog (bottom sheet on mobile, centered on
  desktop, scrim), the backdrop closes every dialog (new for the scanner, the picker and the
  creation sheet, which had none or ignored it), Descartar propuesta asks in a dialog instead of
  the browser's box, and the time zone confirmation gets a real modal with a scrim. Until each
  screen's own task (T07–T13), area descendant rules such as `.routines button` still restyle the
  shared controls inside dialogs mounted in those screens; the final look is checked at delivery
  (DSN-014, DSN-032).
- Verification: `implement --full-suite`, plus `npx tsc --noEmit` and `next build`, reported as
  technical checks. DSN-014's reviewer pass at 390 and 1280 px in both themes is a delivery step.
- Follow-ups for later tasks: T07–T13 remove the descendant control rules of their stylesheets
  and their exception entries; T08 adds the scanner's reticle, starting indicator and in-sheet
  failure inside the `Sheet`; T09's goal sheet uses `Sheet`; T10 reuses `RadioGroup` for the
  routine kind.
- **Dead dialog CSS that existing tests read (decided by the product owner on 2026-12-13, plan
  review Q2).** T05 leaves those rules as they are. Each screen task revises its own tests and
  deletes the dead rules when it migrates its screen: T12 for `community.css` and `com.test.tsx`
  (lines 476, 525, 648–655); T10 for `routines.css`, `rtn.test.tsx` (165–167, 225), `exc.test.tsx`
  (391) and the `rtn-lifecycle` contrast test once `.routines button` goes (it must then inject
  `ui.css`); T08 for `nutrition.css` and `off.test.tsx` (415). Only `.community-sheet::backdrop`
  (`com.test.tsx` 648) keeps a stylesheet on the lock (`community.css`) and blocks DSN-009 (T14);
  `routines.css` and `nutrition.css` stay listed only for their own descendant control rules. This
  is recorded as a non-blocking fitos-web finding affecting T08, T10 and T12 after this plan
  closes and before `implement` starts, never while an implement request is open.
- **Advisory for T11 (no change in T05).** The Descartar `ConfirmDialog` of `ActionCard` is
  rendered inside the `aria-live="polite"` container of `Messages`, so a screen reader may announce
  its text as a live update as well as a dialog; T11, which rebuilds the chat, decides where the
  card and its dialog sit.

## Phase dialog-layer

Decisions 1–7. Add `app/ui/Dialog.tsx` (`Dialog`, `ConfirmDialog`, `Sheet`) and
`app/ui/RadioGroup.tsx`, export them and `CONFIRM_TONES` from `index.ts`/`variants.ts`, change
`Button.tsx` (label as own text) and `Field.tsx` (ref, `aria-invalid`), and add the dialog,
confirm, sheet, radio and busy-button rules to `ui.css` (tokens only, one declaration per line,
motion under no-preference). Catalog: the four specimens in `app/catalog/Catalog.tsx` (imports
unchanged: `../ui`, `./catalog.css`, `lucide-react`, `react`) and any layout in `catalog.css`.

Tests:
- New `tests/ui-dialog.test.tsx`:
  - `the_shared_dialog_handles_focus_and_closing` (DSN-012, frozen name): a test screen with a
    «Abrir» `Button` that mounts a `Dialog` «Editar nota» with a `Field` «Nota» (`data-autofocus`)
    and Cancelar/«Guardar» actions, where Guardar starts an action that stays pending until the
    test resolves it. Checks, in the fallback: `tagName` DIALOG, `aria-modal="true"`, found by
    `getByRole('dialog', { name: 'Editar nota' })`; focus on the field; Tab on Guardar → the field,
    Shift+Tab on the field → Guardar; Escape → gone and focus on «Abrir»; reopen; `mouseDown` and
    `click` on the dialog element → gone and focus on «Abrir»; reopen, a click on the title → still
    open; Guardar → `aria-busy`, Escape and a backdrop press keep it open; resolving closes it.
    Then with `showModal` and `close` stubbed on the prototype: opening calls `showModal` once,
    Tab on the last control does not move focus (left to the browser), a prevented native
    `cancel` event closes it (and not while busy), and closing calls `close`.
  - `every_dialog_is_a_bottom_sheet_below_768_and_centered_above` (DSN-014 contribution): reads
    `ui.css` through the helper and checks the rules of Decision 3 under `(max-width: 767px)` and
    `(min-width: 768px)`, the raised surface, the `--scrim` backdrop, the 2xl top corners and grab
    handle, the action stack directions and that the entry animation sits only under
    `prefers-reduced-motion: no-preference` with motion tokens.
- `tests/ui.test.tsx` (new names, not tied to cases): `a_button_is_found_by_its_own_text`
  (`getByText` returns the `<button>`/`<a>`, with an icon and busy), `a_radio_group_is_a_labelled_set_of_radios`
  (the legend names the group, radios with names and `checked`, `onChange`, hint linked, disabled),
  `a_confirm_dialog_orders_and_focuses_its_actions` (DOM order Cancel then Confirm, the confirm
  is the last button, focus on Cancel or Confirm by `focus`, `alert` gives `alertdialog`, the error
  callout, `canConfirm={false}` hides the confirm, the tone class).
- `tests/ui-catalog.test.tsx`: rows for `Dialog`, `ConfirmDialog` (`ui.CONFIRM_TONES`), `Sheet` and
  `RadioGroup` (disabled), and the openers clicked per panel before the checks; the existing two
  frozen tests keep their names.
- `design-system.test.ts` (DSN-003 tokens defined, DSN-006 motion) and `style-helper.test.ts`
  (SYS-010, guard) cover the new CSS and tests; `error-pages.test.tsx` and `settings.test.tsx` cover
  the T04 buttons after the label change.

## Phase confirmations

Decision 8 for `assistant/DeleteSheet.tsx`, `assistant/Messages.tsx`, `community/BlockSheet.tsx`,
`community/Friends.tsx` (only «Quitar a @x»), `exercises/ExerciseDeleteDialog.tsx`,
`history/ConfirmDelete.tsx`, `progress/ConfirmMeasurementDelete.tsx`,
`routines/RoutineDeleteDialog.tsx`, `routines/RoutineEditor.tsx` (only the discard dialog),
`sessions/DiscardSession.tsx` and `account/ProfileForm.tsx` (only the time zone dialog). Each
file drops its own `showModal`/`open` code, key handlers and traps.

Tests:
- `tests/ai-chat.test.tsx` new `descartar_asks_with_a_confirmation_dialog` (AIA-045, frozen name):
  `assistant.getAction` resolves a pending meal proposal, `assistant.discardAction` is spied and
  `window.confirm` stubbed with a spy; renders `ActionCard`; Descartar → a dialog named
  «¿Descartar esta propuesta?» with Descartar and Cancelar, no discard yet; Cancelar → no dialog,
  Revisar and Descartar still there, focus on Descartar, no discard; Descartar and then the
  dialog's Descartar → `discardAction` called once with the id and «Descartada» shown; the
  `confirm` spy never called.
- `tests/ai-actions.test.tsx`: Decision 12.
- Unchanged and passing: `ai-assistant` (conversation delete), `com` (Bloquear, Quitar),
  `exc` (exercise delete alertdialog), `his.test.ts`/`his.test.tsx`/`session-detail` (session
  delete, `button:last-of-type`, focus), `bdy` (measurement delete), `rtn-lifecycle` (routine
  delete alertdialog, Tab, contrast in both themes), `routine-editor` (discard guard), `ses` and
  `car` (session discard, no primary class), `profile` (time zone: focus on confirm, Tab to
  Cancelar, Escape returns focus).

## Phase sheets

Decision 9 for `community/ReportSheet.tsx` (and deleting `community/Sheet.tsx`),
`hoy/StreakSheet.tsx`, `nutrition/EntrySheet.tsx`, `nutrition/RecipeLogSheet.tsx`,
`nutrition/ScanSheet.tsx` (imports stay relative or `react*`, no canvas, as `off.test.tsx`
requires), `progress/MeasurementSheet.tsx`, `progress/TargetSheet.tsx`,
`routines/ExercisePicker.tsx`, `routines/ExerciseSheet.tsx` and `sessions/DraftSheet.tsx`, with
the callers' props unchanged. `tests/bdy.test.tsx`: Decision 11 (one assertion).

Unchanged and passing: `com` (Reportar: `assertModal` with the select first, counter, errors,
done state), `nav.test.ts` and `hoy.test.tsx` (streak sheet text and Cerrar), `nut-entries`,
`rec-recipes` (the recipe sheet by name «Registrar receta», preview, buttons), `off` (scanner:
name, video, typed code, Cerrar, camera stop, focus to the code field after a failure), `bdy`
(measurement fields, focus on weight, errors), `trp` (target sheet: name, description, invalid
values disable Guardar, the 1–14 alert, Reintentar), `rtn`, `exc`, `acc`, `routine-a11y`,
`ses.test.ts`, `session-logger` (picker and creation sheet: names, radios, fixed kind, order of the
cardio create action before the search, not inert, Tab from the last row to Cerrar, focus to the
search and back to «Añadir ejercicio»), `draft-start`, `rtn-lifecycle` and `ses.test.tsx` (draft
sheet: Continuar first, Cancelar last, Escape returns focus to the trigger that was disabled).

## Phase retired-dialog-css

Decision 10 in `assistant/assistant.css`, `hoy/hoy.css` (with the `streak-figures` rules),
`progress/body.css`, `progress/progress.css`, `routines/routines.css`, `sessions/sessions.css`,
`history/history.css` and `account/account.css`; untouched lines keep their formatting. The
stylesheets that tests read (`nav.test.tsx` 44 px inventory and link padding, `bdy`, `trp`, `rtn`,
`exc`, `rtn-lifecycle`, `ses`, `car`, `his`, `off`) keep every rule those tests read;
`design-system.test.ts` (no raw colour, tokens defined) and `style-helper.test.ts` (SYS-010) pass
over the edited files.

## Phase dialog-lock

Decisions 13 and 14 in `tests/consistency.test.ts`, alongside the two T04 tests (names and
assertions unchanged except the exceptions constant):

- `one_dialog_implementation_remains` (DSN-013, frozen name): one fixture line per rule of
  Decision 13, each reported with file and reason — `<dialog>`, `createElement("dialog")`,
  `role="dialog"`, `role="alertdialog"`, `role={'dialog'}`, `` role={`dialog`} ``,
  `role={open ? 'dialog' : undefined}`, `role={modal && 'alertdialog'}`,
  `node.setAttribute('role', 'dialog')`, `<div aria-modal="true">` without a role,
  `node.setAttribute('aria-modal', 'true')`, `ref.current.showModal()`, `e.key === 'Tab'`,
  `'Tab' !== event.key`, `e.code === 'Tab'`, `switch (e.key) { case 'Tab': … }`,
  `window.confirm('…')`, `globalThis.confirm('…')`, `self.confirm('…')`, `const ask =
  window.confirm; ask('…')`, `window['confirm']('…')`, `const { confirm } = window; confirm('…')`,
  `const { confirm: ask } = globalThis`, `confirm('…')` in a file without its own `confirm`, a
  `.x::backdrop` rule, a
  `dialog[open]` rule and a `[role="dialog"]` rule; non-violations next to them stay unreported
  (`role="status"`, `role={busy ? 'status' : undefined}`, `e.key === 'Escape'`, a `confirm`
  method of another object such as `sessions.confirm()`, a `confirm()` call in a file that declares
  `function confirm()`);
  the same constructs under `ui/` are not checked; and a fixture screen built with `ConfirmDialog`
  passes. Then the real app has no TSX violation at all and no CSS violation except
  the allowed `community/community.css: .community-sheet::backdrop`; every file of the §5 table
  exists, imports its component from the `ui` folder and renders it as a JSX element; `app/ui`
  exports `Dialog`, `ConfirmDialog` and `Sheet`; and `community/Sheet.tsx` is no longer in the
  listing.
- `a_direct_control_outside_ui_fails_the_check` and `every_exception_names_its_task` (DSN-007,
  DSN-008) pass with the shortened list.
