# Plan T08 (fitos-web): Nutrición on the shared components, source tabs and scanner sheet

Proposal `nature-overhaul` (frozen), base `cb7ca72` (develop with web T01–T07 integrated). Cases:
OFF-054 (OFF-R08, modified: the sources as tabs and the ways to log as one segmented control),
OFF-055 (OFF-R10, modified: the scanner sheet with a starting indicator, the reticle, the failure
inside the sheet and the backdrop) and DSN-026 (DSN-R10, manual; this task adds its automated
contribution). Sources: DESIGN.md v3.0 («Depth system», «Layers, sizes and icons», «Component
layer», «Buttons», «Cards», «Inputs and forms», «Dialogs and sheets», «Navigation and segmented
controls», «Badges, chips, and status», «Feedback», «3. Nutrition»), decisions D05, D06, D16 (Añadir
alimento with tabs and segmented modes and the scanner sheet: «Segmented, pestañas con teclado y
`aria-controls`, retícula del escáner con indicador de arranque; sin pasos nuevos»), D17 and D22, the
inventory (`INVENTARIO.md` §4, §5, §7 and `detalle-2` §3, the Nutrición and Añadir alimento
sections), the T04–T07 plans and notes (component rules, consistency lock, Dialog, shell, Hoy) and
the product owner's decision of 2026-12-13 recorded as finding
`fitos-web-T05-F90fb6dcb7a164735b5997d31bfcfbe69` (each screen task revises its own tests that read
dead dialog CSS and deletes those rules; for T08 `off.test.tsx` line 415 and the `.nutrition-dialog`
rules of `nutrition.css`).

No persisted data, backend or contract change (`changes_data: false` in every phase). No new
product data and no new copy except the scanner's starting line «Abriendo la cámara…», chosen by
the product owner on 2026-12-13 (decision 9). No Recharts, no Stitch, no new shared component.
The running Docker stack is not touched. No prototype was built: the code, the tests, the specs and
the inventory were read, plus one read-only probe of the consistency check over a copy of the base
tree.

Revision 3 (after the re-check of operation c031e0460c18492e): the `nav.test.tsx` revision of
decision 11a moves into phase `day`, the phase that deletes the two old 44 px rules; `day` also adds
both replacement rules, so every phase stays green (see *Phase day* and *Phase lock*).

Revision 2 (after the independent review of operation 23149664492c4251): the product owner's answers
of 2026-12-13 are decisions 9 (Q1, the scanner's starting line «Abriendo la cámara…») and 11a (Q2,
the dead-CSS decision applied to the two pinned 44 px rules of `nav.test.tsx`, which also stops
those rules from restyling ui `ButtonLink`s); the date strip keeps 44 px days with eight days at
390 px (decision 7); the revised `tgt-target.test.tsx` line 271 checks the elements, not an import
specifier; the fitos-docs finding is corrected (decision 14); phase `day` depends on `add-food`.

## Product owner's answers (2026-12-13)

- **Q1 — the scanner's starting line.** «Abriendo la cámara…» with a decorative `Spinner`; the 10de
  concept text is a notice shown before permission and would be wrong once permission is granted.
  The frozen test finds the starting status by its role, not by its wording (decision 9).
- **Q2 — the pinned 44 px rules.** Apply the dead-CSS decision of 2026-12-13: delete
  `.nutrition-primary` and `.nutrition-summary-link` and revise `nav.test.tsx`
  `the_interactive_controls_reach_44_px`, dropping those two and narrowing the remaining nutrition
  selectors to the plain text links that stay (recipe names, date-strip days, the attribution
  link), keeping its 44 px and padding checks, so that no pinned rule restyles ui `ButtonLink`s
  (decision 11a).

## Audit (base cb7ca72)

- **Routes.** `app/app/nutricion/page.tsx`, `objetivo/page.tsx`, `recetas/page.tsx`,
  `recetas/nueva`, `recetas/[id]`, `recetas/[id]/editar` render `<h1>Nutrición</h1>`,
  `NutritionSegments` and the screen; `anadir/page.tsx` renders `AddFood` (its own h1 «Añadir
  alimento») and `comidas/page.tsx` renders `LabelManager` (its own h1 «Gestionar comidas»). The
  title is rendered once per screen (NAV-048, T06). The pages need no change.
- **Lock.** T08 owns 19 entries of `tests/consistency.test.ts`: the 18 files `nutrition/AddFood`,
  `DateStrip`, `Day`, `DaySummary`, `FoodDetail`, `FoodForm`, `FoodSearch`, `LabelManager`,
  `Objetivo`, `OffCopyForm`, `OffProductDetail`, `OffSearch`, `QuantityStep`, `QuickEntry`,
  `RecipeDetail`, `RecipeEditor`, `RecipeList`, `TargetForm` (`.tsx`) and `nutrition/nutrition.css`.
  A probe of `check()` over the base tree lists 85 direct `<button>`, `<input>` and `<select>`
  elements in those files and 20 flagged rules in `nutrition.css`: button, input and select
  selectors (`.nutrition-day button`, `.nutrition-add button, .nutrition-labels button, .nutrition-
  dialog button, .nutrition-entry-actions button`, `.nutrition-modes button[aria-current],
  .nutrition-form button:last-child`, `.nutrition-form input …`, `.nutrition-target-form input`,
  `.nutrition-target-form button`, `.nutrition-recipes button …`, `.nutrition-recipe-step-panel
  input …`, `.nutrition-add .nutrition-tabs button[aria-selected=true]`, `.nutrition-summary-line
  button`, `.nutrition-date input`), the control token `--scrim` on `.nutrition-dialog-backdrop`, a
  button look on a link (`.nutrition-strip a[aria-current]` and the `.nutrition-primary` link fill)
  and `.nutrition-primary` as a class on a direct control (the editor's «Guardar receta»).
  `EntrySheet`, `RecipeLogSheet` and `ScanSheet` were migrated to the ui `Sheet` by T05 and are not
  listed; `NutritionSegments` has no violation (it reuses the shell's `.segmented-control`).
- **Día** (`Day.tsx`, `DaySummary.tsx`, `DateStrip.tsx`). `.nutrition-day button` paints every
  button of the day primary green; «Editar», «Eliminar» and «Confirmar eliminación» look the same
  (only the order of two rules neutralises them). Meals are bordered `section.nutrition-meal`
  cards; badges are ad hoc spans; the empty and future states are muted blocks. `DaySummary` is a
  `position: sticky; top: 0; z-index: 2` panel on `--action-soft` with a 20 px radius: while the
  meals scroll under it the rounded corners and the gap above show the content, and it sits under
  nothing on its own layer (DSN-026: «Día's summary no longer shows content through it»); its
  «Ver detalle» is a direct `<button>` hidden from 768 px by `.nutrition-summary-line button`, and
  «Definir objetivo» is a plain link (`.nutrition-summary-link`). The date strip is a row of links
  whose current day is filled with `--action-primary` (a button look on a link), scrolls
  horizontally (`overflow-x: auto`), uses a native `<input type="date">` and glyph arrows «←» «→».
- **Comidas** (`LabelManager.tsx`). A list with direct buttons («Renombrar», «Guardar»,
  «Cancelar», «↑», «↓», «Eliminar») and inputs; deleting a label has no confirmation (NUT-009 flow,
  pinned by `nut-labels.test.tsx`).
- **Objetivo** (`Objetivo.tsx`, `TargetForm.tsx`, `TargetHistory.tsx`). Bordered cards, a
  `.nutrition-target-form` with direct inputs and a primary button, the history with an ad hoc
  «Activo» badge, the coherence warning on `--attention-soft`.
- **Recetas** (`RecipeList.tsx`, `RecipeDetail.tsx`, `RecipeEditor.tsx`, `RecipeLogSheet.tsx`).
  Direct buttons and fields; «Editar» is a link filled primary while «Registrar» is neutral; the
  step pills put text on `--surface-sunken`; inline delete confirmation.
- **Añadir alimento** (`AddFood.tsx` and the food and Open Food Facts components). Two selection
  languages on one screen: `nav.nutrition-modes` with three buttons marked `aria-current="page"`
  and filled primary, and `div[role=tablist].nutrition-tabs` with two `role="tab"` buttons without
  ids, `aria-controls`, arrow keys or roving tab index and one `role="tabpanel"` without
  `aria-labelledby`. `.nutrition-form button:last-child` makes the last button of a form primary
  by position («Volver» in `OffCopyForm`, «Volver a cargar» in `QuantityStep`, «Añadir comida» in
  `LabelManager`). Errors and notices are bordered paragraphs (`.nutrition-off-error`, with a
  missing border colour before T02). `FoodSearch` shows `food.kcal` unformatted.
- **Scanner** (`ScanSheet.tsx`, `OffSearch.tsx`). The sheet is the ui `Sheet` (T05) with a bare
  `<video>`, «Apunta la cámara al código de barras», the 20 s notice and the typed-code form. While
  `getUserMedia` is pending nothing shows that the camera is starting, there is no reticle, and a
  camera failure stops the camera, closes the sheet and shows the reason on the screen with focus
  on the screen's code field (`OffSearch.cameraFailed`). The ui `Dialog` already closes on a
  backdrop press and the sheet's unmount stops the camera.
- **Stylesheet.** `nutrition.css` is 18 minified lines with six button recipes, five field recipes,
  seven card recipes, `rgba`-free but with literal `z-index: 2/20`, `opacity: .6`, breakpoints at
  600 px, the dead `.nutrition-dialog*` rules (no element carries them since T05) and the
  `.nutrition-tabs` track.
- **Shared layer available.** `Button`/`ButtonLink`/`IconButton` (primary, secondary, tertiary,
  danger), `Card` (carved, raised, flat; `as` section/ul/ol; `aria-label`), `ListRow`, `Stat`,
  `Field` (text, search, date; `ref`), `Select`, `NumberField` (text mode over `DecimalInput`),
  `Segmented` (buttons with `aria-pressed`, or links with `aria-current`), `Tabs` (tablist with
  ids, `aria-controls`, `aria-labelledby`, roving tab index, arrows, Home and End), `Badge`,
  `Chip`, `Callout`, `Spinner`, `Sheet`, `IconFace`. `.ui-control[aria-invalid="true"]` already
  draws the danger outline. `Tabs` renders every panel (hidden when not selected). The segmented
  and tabs track (`.ui-segmented, .ui-tabs-list`) does not wrap.
- **What existing tests pin** (names unchanged; assertions kept unless listed under *Pinned
  assertions that change*):
  - `off.test.tsx`: the tab names «Mis alimentos» and «Open Food Facts» with `aria-selected`; the
    mode button «Crear alimento manual» in both tabs; every label, button name and message of the
    search, the code, the results (each row a list item with a `<strong>` name, brand, «372 kcal
    por 100 g», «Ración 40 g», «Open Food Facts», «Datos incompletos…»; the only list items on the
    screen), the detail (region «Detalle del producto», its buttons exactly «Volver» and
    «Completar y guardar» for an incomplete product), the copy form (form «Copia del producto»,
    two alerts after a 422 on two fields, two «Falta este valor») and the saved copy; one alert at
    a time with exact text for the two format errors; `scan.ts`, `ScanSheet.tsx` and
    `OffSearch.tsx` import only relative or `react` modules and never mention `canvas`
    (OFF-041); the scan tests (`the_camera_reads_a_code_after_an_explicit_tap`,
    `the_camera_always_stops`, `an_unreadable_code_is_explained_without_blocking`, the
    unsupported and desktop cases) and `the_search_screens_work_at_every_width_and_theme`
    (`.nutrition-attribution a` 44 px, an `overflow-wrap: anywhere` declaration, no `width` of
    100 px or more and no hex in `nutrition.css`).
  - `nut-day.test.tsx`: meal regions carry the class `nutrition-meal`; exact texts «320 kcal»,
    «17,9 g», «33 kcal» (three), `/P 1,0 g/` (three), the summary's «101 kcal», «3,3 g»…; the
    fiber row is the parent of the «Fibra» label and holds «5,0 g» and «parcial» with its
    `aria-label`; badges «Entrada rápida» and «Receta» inside the entry's `li`.
  - `nut-entries.test.tsx`: buttons «Elegir alimento», «Entrada rápida», «Guardar en el día»,
    «Registrar entrada rápida», «Editar», «Eliminar», «Confirmar eliminación»; «Vista previa:
    185 kcal…» as one text; «Día futuro · Solo lectura»; the link «Volver al día».
  - `nut-foods.test.tsx`, `acc.test.tsx`: labels «Nombre», «kcal por 100», «Proteína por 100»…,
    «kcal», «Proteína», «Cantidad», «Raciones», «Cantidad de Avena»; four «Revisa este valor»;
    `aria-invalid` `"true"`/`"false"`; the Spanish decimal message as an alert.
  - `nut-labels.test.tsx`: list items with a `<strong>` name, «Renombrar», «Nuevo nombre de
    Snacks», «Guardar», «Subir Merienda», «Eliminar Comida» deleting at once, «Nueva comida»,
    «Añadir comida», «Puedes tener como máximo 8 comidas».
  - `tgt-target.test.tsx`: the segments nav «Secciones de Nutrición» with three links and
    `aria-current`; regions «Objetivo activo» and «Historial de objetivos»; the active text
    «2000 kcal · P 100,0 g · C 100,0 g · G 20,0 g»; every summary string («Te quedan 720 kcal»,
    «720 kcal», «1680 de 2400 kcal», «120,0 de 160,0 g», «130 kcal por encima» twice without an
    error, alert or danger class, «12,0 g de fibra»…), `getByText('Energía').closest('dl')` with
    `data-collapsed`, the «Ver detalle» button with `aria-expanded`, the heading class
    `nutrition-summary-title` (with a target) or `''` (without); in `nutrition.css` the sticky
    `.nutrition-summary` at `top: 0`, the 767 px block (sr-only title with `clip`, the line
    `nowrap`, its `strong` ellipsis, `max-height: 60vh` and `overflow-y: auto`), a separate single
    767 px block for `.nutrition-target-history li` (column, gap xs), and the history row as
    three spans (values, dates, «Activo»).
  - `rec-recipes.test.tsx`: the first link of each recipe row is its name; «4,0 raciones · 3
    ingredientes», «410 kcal / ración»; regions «Por ración», «Ingredientes», «Vista previa de la
    receta», «Editor de receta»; the list «Pasos de la receta»; «¿Eliminar la receta?» and
    «Confirmar eliminación» inline, the food row's «Confirmar eliminación» inside the row
    (REC-012); the 767 px rules `.nutrition-recipe-ingredients li` and
    `.nutrition-recipe-ingredient` exactly `{grid-template-columns: 1fr}`; no px width above 390.
  - `nav.test.tsx` `the_interactive_controls_reach_44_px`: two `nutrition.css` rules holding the
    selector lists `.nutrition-day a, .nutrition-date a, .nutrition-recipes a, .nutrition-recipe
    a, .nutrition-primary` and `.nutrition-summary-link, .nutrition-segments a, .nutrition-form a`
    with `min-height: 44px` and `padding-inline: var(--space-md)`.
  - `ai-actions.test.tsx`: the proposal review texts and buttons of `AddFood`.
  - `design-system.test.ts`, `style-helper.test.ts` (T01 guard), `consistency.test.ts`
    (`DIALOG_SURFACES` lists `EntrySheet`, `RecipeLogSheet` and `ScanSheet` as `Sheet`).

## Decisions

1. **Scope.** Every file of `app/nutrition` with a lock entry is rebuilt from `app/ui`; the three
   sheets keep the ui `Sheet`; `NutritionSegments` moves to the ui `Segmented` (links) so Nutrición
   no longer depends on the shell's `.segmented-control`. Behaviour, copy, routes, API calls and
   accessible names stay as they are, except what OFF-054 and OFF-055 change (decisions 7–10).
   The 19 T08 entries leave `tests/consistency.test.ts`; nothing is added to the list.
2. **Buttons.** One primary per card or section, never by position: Día's empty state «Añadir
   alimento», «Guardar» and «Crear alimento», «Registrar entrada rápida», «Guardar en el día»,
   «Guardar objetivo», «Guardar y añadir al día» (or «Completar y guardar» / «Ver mi copia» when
   it is the only action), «Guardar copia», «Añadir al día», «Crear receta», «Registrar» (recipe
   detail), «Continuar» and «Guardar receta» (editor), «Buscar» (Open Food Facts). Secondary for
   the rest of the actions, including «Editar» (entries; the recipe «Editar» becomes a secondary
   `ButtonLink`), «Duplicar», «Renombrar», «Cancelar», «Volver a cargar», «Reintentar»,
   «Reintentar búsqueda», «Ver más», «Ver producto», «Elegir alimento», «Ver detalle», «Buscar
   código», «Escanear código», «Ya está guardada», «Reintentar notificación», «Atrás» and «Añadir
   {alimento}». Tertiary for low-emphasis navigation and reversible removal: «Volver» (details
   and copy form), «Gestionar comidas», «Definir objetivo» (TGT-014's discreet link, a tertiary
   `ButtonLink` as Hoy's «Fijar un objetivo»), «Ver detalle» of the summary and «Quitar
   {alimento}» (a draft ingredient). Danger for «Eliminar», «Confirmar eliminación», «Eliminar
   del día» and «Eliminar {comida}»: «Editar» and «Eliminar» now differ (DSN-026). Links that
   navigate are `ButtonLink`s («Añadir alimento», «Crear receta», «Iniciar sesión», «Volver al
   día»); the recipe name links, the date-strip days and the attribution link stay plain links.
3. **Confirmations stay inline.** Deleting an entry, a food or a recipe keeps its inline question
   with a danger «Confirmar eliminación» and a secondary «Cancelar» (REC-012's test confirms
   inside the food row; NUT-017 and the recipe lifecycle test click the same names). Deleting a
   meal label keeps no confirmation (NUT-009). DESIGN.md «Buttons» says a danger action is
   followed by a `ConfirmDialog` unless reversible by spec: this difference goes to the fitos-docs
   finding of decision 14, not into this task.
4. **Fields.** Every input, select and decimal input is a `Field`, `Select` or `NumberField`
   (text mode, so the caller keeps the text and the Spanish decimal message stays the
   `DecimalInput` alert). Labels keep their exact text. Field errors use the `error` prop
   («Revisa este valor», «Revisa el nombre», «Cantidad no válida», «Las raciones deben estar
   entre 0 y 100», the two Open Food Facts format messages), shown only where they are shown today
   (never together with the unreadable-number message); the caller's `aria-invalid` is passed as
   today, so valid fields keep `aria-invalid="false"`. A missing Open Food Facts value keeps
   `aria-invalid="true"` (danger outline from `ui.css`) and shows «Falta este valor» as the
   field's hint. The search fields are `type="search"`; the day picker is a `Field` of type
   `date` labelled «Elegir fecha». The two Open Food Facts format errors move from one shared
   paragraph to the error of their own field (search or code), keeping one alert at a time with
   the same text.
5. **Surfaces.** Content is carved and actions raised. Meals: `section.nutrition-meal` (the
   region with its name, class kept for `nut-day`) holding a carved `Card` with the meal heading,
   a secondary `ButtonLink` «Añadir alimento» and the entries divided by `border-subtle`; each
   entry keeps its name, quantity, kcal (Fraunces, tabular) and the «P · C · G» line, with
   «Entrada rápida» as a neutral `Badge` and «Receta» as a positive `Badge`. The empty day, the
   detail and copy panels, «Objetivo activo», the form panels, the recipe values, the preview and
   the lists are carved `Card`s (sections keep their region names); lists use `Card` as `ul`/`ol`
   and `ListRow` where the pinned structure allows (Open Food Facts results, my foods); the
   recipe list, the recipe ingredients, the labels and the target history keep their own `li`
   markup (pinned first link, `<strong>` names or three spans) inside a carved list `Card`.
   Notices and errors are `Callout`s: future day (info), coherence warnings (caution, inside a
   `role="status"` wrapper as today), «Datos incompletos…» and «Los datos no cuadran» (caution
   `Badge`s), every error with `role="alert"` and its existing action as a secondary button.
   Loading stays the existing `role="status"` text (skeletons are T14). The step list of the
   recipe editor becomes a carved track whose current step has the positive pill fill
   (`--action-pill`, `text-primary`); no text sits on `--surface-sunken`.
6. **Día's summary.** `DaySummary` keeps its markup contract (the `dl` rows, `data-collapsed`,
   the heading classes, «Ver detalle» with `aria-expanded`/`aria-controls`, the exact strings) and
   becomes the sticky raised layer DESIGN.md gives sticky summaries: `position: sticky; top: 0;
   z-index: var(--z-sticky)` on an opaque `--surface-raised` with `--shadow-raised`, so the meals
   scroll under it and are no longer seen through or around it. The remaining kcal line is set in
   Fraunces. «Ver detalle» is a tertiary `Button` inside `span.nutrition-summary-toggle`, which
   the 768 px rule hides (the lock forbids the old `button` selector). No ring or meter is added
   here: a ui `Meter` or `Ring` repeats its label and value as text, which would duplicate the
   pinned «Energía», «Fibra» and «x de y» matches; Hoy already shows the day's ring and meters.
7. **Date strip.** The strip stays the `nav` «Días» of links with `aria-current="date"`; the
   current day is carved (`--surface-card`, `--shadow-carved`, `text-primary`), the others are
   `text-secondary`, the day number in Fraunces. `stripDays` gives up to eight days (today, the six
   before it and a selected date outside them). The strip becomes `display: grid;
   grid-template-columns: repeat(auto-fit, minmax(44px, 1fr)); gap: 0` and each day link has
   `min-width: 0`, `min-height: 44px` and `padding-inline: 0` (the day name and number centred in
   their column): at 390 px (358 px of content) eight days get 44.75 px each and seven get 51 px,
   and below 352 px the grid wraps to a second row instead of scrolling sideways or shrinking a day
   under 44 px (DSN-R10, NAV-R08 touch targets). `auto-fit` collapses empty tracks, so the days
   stretch on wide screens. No rule gives the strip links a horizontal padding (decision 11a). The
   arrows are links «Día anterior» and «Día siguiente» around a raised `IconFace` with chevron
   icons (as the top-bar links of T06); the date picker is the `Field` of decision 4 on the next
   row of `.nutrition-date`.
8. **Añadir alimento (OFF-054, OFF-R08).** The ways to log are one ui `Segmented` (buttons)
   labelled «Modo de registro» with «Buscar alimento», «Crear alimento manual» and «Entrada
   rápida»; the selected one is `aria-pressed` (Buscar alimento while choosing a quantity, as
   today), and none is primary. The sources are the ui `Tabs` labelled «Origen del alimento» with
   «Mis alimentos» and «Open Food Facts», controlled by `AddFood`; each tab has its id,
   `aria-controls` and its panel's `aria-labelledby`, the arrows (wrapping), Home and End move the
   selection and the focus, and only the selected tab is in the tab order. Only the selected
   panel gets content, so each source mounts only while shown, as today (choosing «Mis alimentos»
   still closes an open product). `.ui-segmented, .ui-tabs-list` gain `flex-wrap: wrap` in
   `ui.css`, so a track never overflows a narrow screen (it replaces the pinned `.nutrition-tabs`
   wrap; shared change, no other markup changes).
9. **Scanner sheet (OFF-055, OFF-R10).** `ScanSheet` keeps its props and its camera, detector,
   check-digit, timing and stop logic and gains a phase: *starting* until `getUserMedia` resolves
   and the stream is on the video, *running*, or *failed*. The video sits in a carved frame
   (`.nutrition-scan-frame`, `--surface-card`, `--shadow-carved`, radius `lg`). While starting, a
   `role="status"` line «Abriendo la cámara…» with a decorative `Spinner` shows under the frame and
   there is no reticle (the product owner's answer to Q1, 2026-12-13); once running, the status is
   gone and an `aria-hidden` reticle (`.nutrition-scan-reticle`, 2 px `--action-primary`, radius
   `md`) is drawn over the video inside the same frame. On a camera failure the sheet stops the
   camera, stays open, replaces the frame by an error `Callout` (`role="alert"`) with the existing
   reason («No tenemos permiso…», «No encontramos ninguna cámara…», «No se ha podido abrir la
   cámara…») and moves the focus to «Escribir código», whose form keeps working. The backdrop
   closes the sheet through the ui `Dialog` and the unmount stops the camera, in every phase.
   `onError` still reports the failure: `OffSearch` keeps the reason and shows it on the screen
   once the sheet is closed (never twice while it is open). No icon library enters the three scan
   files (OFF-041's import check).
10. **Open Food Facts states.** Unavailable (with the countdown and «Reintentar» enabled only
    after the wait), error and not found are error `Callout`s with `role="alert"` and their
    existing actions; «Sin resultados» stays a short carved block with its sentence; the unsupported
    reason stays one muted `role="status"` line; the closed-sheet scan note is a caution `Callout`.
    Result rows are `ListRow`s with the `<strong>` name, brand, values per 100, serving, the
    source as a static `Chip` «Open Food Facts» and «Ver producto» as the row action.
11. **Stylesheet.** `nutrition.css` is rewritten with one declaration per line (D06), tokens
    only, `var(--z-sticky)` instead of literal z-indexes, the 767/768 px breakpoints only, no
    button, field, dialog or `.ui-*` selector, no control token, no button look on a link, no
    `overflow-x` scrolling, text coloured only with `text-*`, `action-text` and
    `attention-text`. It keeps layout (grids, gaps, widths up to `max-width`), the classes the
    tests pin and the pinned rules: `.nutrition-summary` sticky at `top: 0`; the 767 px summary
    block; the 768 px block with only `.nutrition-summary-toggle { display: none }`; the separate
    767 px history block; the exact 767 px recipe rules; `.nutrition-attribution a` at 44 px; an
    `overflow-wrap: anywhere` rule. The dead `.nutrition-dialog-backdrop`, `.nutrition-dialog` and
    `.nutrition-dialog > div:last-child` rules and every rule of the retired modes, tabs and
    button recipes are deleted.
11a. **The 44 px link rules (the product owner's answer to Q2, 2026-12-13).** The two rules
    `.nutrition-day a, .nutrition-date a, .nutrition-recipes a, .nutrition-recipe a,
    .nutrition-primary` and `.nutrition-summary-link, .nutrition-segments a, .nutrition-form a`
    are deleted, with the dead classes `.nutrition-primary` and `.nutrition-summary-link`. Their
    descendant selectors would have given every ui `ButtonLink`, the `IconFace` arrows and the
    segmented options inside Día, Recetas and the forms `padding-inline: var(--space-md)` above
    `.ui-button` (0,1,1 over 0,1,0), which the lock forbids correcting with a `.ui-` selector. In
    their place: `.nutrition-recipe-list a, .nutrition-attribution a { display: inline-flex;
    align-items: center; min-height: 44px; padding-inline: var(--space-md); }` for the plain text
    links (recipe names and «Ver en Open Food Facts»), and the strip days of decision 7 with
    `min-height: 44px` and no horizontal padding. Every other link of Nutrición is a ui
    `ButtonLink` (44 px from `--control-height`), a ui `Segmented` option or an `IconFace` link.
    `nav.test.tsx` changes as listed under *Pinned assertions that change*. Phase `day` makes this
    whole change at once: it deletes the two old rules, adds both replacement rules to
    `nutrition.css` (`.nutrition-recipe-list a, .nutrition-attribution a` and the `.nutrition-strip
    a` days) and revises `nav.test.tsx`. The test reads the stylesheet, so it passes after `day`;
    the recipe name links take the `.nutrition-recipe-list a` rule once phase `recipes` (which
    depends on `day`) adds the `div.nutrition-recipe-list` wrapper.
12. **Formatting only where it is a bug.** `FoodSearch` and the editor's food rows format kcal with
    the module's `kcal()` (they showed the raw number); other texts are unchanged (the ISO dates of
    `AddFood` and `RecipeLogSheet` stay as they are, no case covers them).
13. **Tests.** The three frozen names are plain, unparametrized `test()` calls (decision 15). Every
    other existing test keeps its name; the assertions that change are listed below with what
    forces them. New tests are proved to fail against the base files once.
14. **Findings.** After the plan closes and before implement, one non-blocking fitos-docs finding
    on what Nutrición keeps by its frozen cases and pinned tests: (1) DESIGN.md «Buttons»: danger
    always followed by a `ConfirmDialog` vs the inline confirmations of Día, Mis alimentos and the
    recipe detail (REC-012, NUT-017) and the unconfirmed label deletion (NUT-009); (2) DESIGN.md
    contradicts itself and NUT-026/TGT-016: «Navigation and segmented controls» says «a date … is a
    compact button or a sheet, never a second row of pills», while «3. Nutrition» says «The
    selected day's date strip and macro summary follow inside Día»; (3) DSN-R04 («Screens MUST
    build … macro lines … only from app/ui») and DESIGN.md «Page structure» (`MacroLine` for every
    place macros are listed) vs the short «P x g · C x g · G x g» lines that `nut-day.test.tsx`,
    `tgt-target.test.tsx` (line 104) and `rec-recipes.test.tsx` pin in Nutrición, while the ui
    `MacroLine` writes the labels out (finding fitos-web-T07-F287…); (4) the scanner's starting
    line «Abriendo la cámara…» (product owner, 2026-12-13) is new copy for OFF-R10; (5) fitos-web
    `docs/design/concepts/10de/manifest.json` concept-02 still says a denied camera «cierra la hoja
    y deja una nota en la pantalla de búsqueda», which modified OFF-R10 and OFF-055 now contradict
    (historical concept, not changed by this task).

### New and changed tests

- `tests/off.test.tsx` — `the_sources_are_tabs_and_the_ways_to_log_a_segmented_control` (OFF-054,
  frozen): renders `AddFood`; focuses «Mis alimentos»; ArrowRight selects and focuses «Open Food
  Facts», ArrowLeft returns; at each step exactly one tab has `tabIndex` 0 (the selected one, the
  other −1), each tab's `aria-controls` names an element with `role="tabpanel"` whose
  `aria-labelledby` is that tab, the selected panel is shown and holds its source («Buscar
  alimento» or «Buscar por nombre o marca») and the other is hidden; the ways to log are one group
  «Modo de registro» with three buttons; selecting «Entrada rápida» makes it the only
  `aria-pressed="true"` and shows the quick entry form; no option has the primary class, and no
  `nutrition.css` rule with a positional pseudo-class (`:first-child`, `:last-child`, `:nth-*`)
  sets a primary fill or the halo.
- `tests/off.test.tsx` — `the_scanner_sheet_shows_its_states` (OFF-055, frozen): with the simulated
  touch browser, a camera whose `getUserMedia` resolves only when the test says: after «Escanear
  código» the sheet «Escanear código de barras» shows the starting status (found by its role
  `status`, not by its wording) and no reticle; after the
  stream arrives the status is gone and the `aria-hidden` reticle sits in the same frame as the
  video; a press on the backdrop (the dialog element) closes the sheet and stops every track, and
  the detector stops reading. Then a camera that fails: the sheet stays open with an alert holding
  the reason and the «Escribir código» field focused; the backdrop closes it.
- `tests/nut-design.test.tsx` (new file) — `nutrition_follows_the_v3_recipes` (DSN-026 task
  contribution): Día with a target and entries renders the meals as carved ui `Card`s inside
  `section.nutrition-meal`, «Editar» secondary and «Eliminar» danger (different classes) and the
  summary region; `nutrition.css` gives `.nutrition-summary` `position: sticky`, `top: 0`,
  `z-index: var(--z-sticky)`, the opaque `--surface-raised` and `--shadow-raised`; an empty
  `FoodForm` submit marks the required fields `aria-invalid="true"` on `ui-control` inputs and
  `ui.css` outlines `.ui-control[aria-invalid="true"]` with `--danger`; the recipe detail has one
  primary action («Registrar») and «Editar» and «Eliminar» differ; `nutrition.css` colours text only
  with `text-*`, `action-text` or `attention-text`, never sets text on `--surface-sunken`, has no
  `overflow-x: auto|scroll`, no literal `z-index` and no `width` of 100 px or more. The reviewer's
  pass at 390 and 1280 px in light and dark stays manual (delivery).
- No other new test; the existing nutrition tests cover the rebuilt screens through their roles,
  names and texts.

### Pinned assertions that change (each forced as stated)

- `off.test.tsx` `a_denied_camera_falls_back_to_typing` (OFF-046): it asserted that the sheet
  closes and the screen's «Código de barras» gets the focus. OFF-R10 (modified) and OFF-055 now
  require the failure inside the sheet with the typed-code field. Revised: after the denied
  camera the sheet stays, shows «No tenemos permiso para usar la cámara. Escribe el código.» once
  and focuses «Escribir código»; after «Cerrar» the screen shows the same line once and a typed code
  on the screen field still finds «Avena integral» (the original fallback assertions kept).
- `off.test.tsx` `the_search_screens_work_at_every_width_and_theme`: the two `.nutrition-dialog`
  assertions (line 415) read rules no element uses since T05; the product owner's decision of
  2026-12-13 (finding F90fb…) has T08 revise them and delete the rules. Revised: the nutrition
  sheets import `Sheet` from `../ui`, and `ui.css` gives `.ui-dialog-surface` `overflow-y: auto`
  and a `max-height` in both the 767 px and the 768 px blocks. The `.nutrition-tabs` wrap (line
  417) is forced by OFF-054/OFF-R08 and the lock: the tab list is now the ui `Tabs` and
  `nutrition.css` may not style it. Revised: `AddFood` imports `Tabs` from `../ui` and `ui.css`
  gives `.ui-segmented, .ui-tabs-list` `flex-wrap: wrap`. Lines 416, 418–420 unchanged.
- `tgt-target.test.tsx` `the_day_summary_is_one_line_on_mobile` (line 246): the 768 px block
  `[['.nutrition-summary-line button', {display: 'none'}]]` becomes
  `[['.nutrition-summary-toggle', {display: 'none'}]]` — forced by the lock (T08 removes
  `nutrition.css` from the exceptions and a `button` selector fails the check). The rest of the
  test is unchanged.
- `tgt-target.test.tsx` `the_objetivo_route_loads_the_nutrition_styles` (line 271): the selectors
  `.nutrition-target-form input` and `.nutrition-target-form button` become `.nutrition-target-form`
  (its layout rule) — forced by the lock (field and button selectors fail the check). In their
  place the test checks the elements: `readSource` of `TargetForm.tsx` has `NumberField` and
  `Button` elements and no `input` or `button` element, and the rendered `TargetForm` has five
  `ui-number-field` fields with `ui-control` inputs and one `ui-button` submit «Guardar objetivo».
  The `./nutrition.css` import check and `.nutrition-target-history li` stay.
- `nav.test.tsx` `the_interactive_controls_reach_44_px`: the nutrition entry pinned the two rules of
  decision 11a. The product owner's answer to Q2 (2026-12-13, the dead-CSS decision) has T08
  delete them and narrow the check: the nutrition entry becomes `[".nutrition-recipe-list a,
  .nutrition-attribution a", ".nutrition-strip a"]`, both with `min-height: 44px`; the first joins
  the `textLinks` set (so `padding-inline: var(--space-md)` is still checked for the plain text
  links) in place of the two old lists; the strip days are checked for 44 px only, since a 16 px
  side padding cannot fit eight 44 px days at 390 px (decision 7). Every other entry of the test
  is unchanged. Made in phase `day`, together with the deletion of the old rules and the addition of
  the new ones.
- `tests/consistency.test.ts`: the 19 T08 entries are deleted (stale entries fail).

## Impact and regression

- Only `app/nutrition`, one shared rule of `app/ui/ui.css` (decision 8) and the tests named above
  change. Hoy reads `nutrition.day()` from `app/nutrition/api.ts`, which does not change; the
  assistant's proposal flow (`AddFood` with `actionId`, `QuantityStep`) keeps its texts and
  buttons (`ai-actions.test.tsx`).
- `flex-wrap: wrap` on the shared track only applies when the options cannot fit; Entreno's,
  Progreso's and the catalog's segmented controls keep their markup and fit as today.
- Nutrición stops using the shell's `.segmented-control` (still used by Entreno and Progreso, and
  pinned in `shell.css` by `nav.test.tsx`).
- The full suite runs (`--full-suite`), plus `npx tsc --noEmit` and `next build`; a local
  `next start` smoke checks `/app/nutricion`, `/app/nutricion/anadir`, `/app/nutricion/comidas`,
  `/app/nutricion/objetivo` and `/app/nutricion/recetas` answer 200 (the Docker stack is left
  alone).
- No persisted data, API, contract, migration or seed change.

## Phase day

Día and Comidas (it depends on `add-food`, which changes the shared segmented track Día's segments
use and deletes button rules of `nutrition.css` that also covered Día and Comidas). Rebuild `Day.tsx` (error and future `Callout`s, the action error, the tertiary
«Gestionar comidas», the carved empty state with the primary «Añadir alimento», the meals of
decision 5, the entry actions and inline confirmation of decisions 2–3, `EntrySheet` unchanged),
`DaySummary.tsx` (decision 6), `DateStrip.tsx` (decision 7), `NutritionSegments.tsx` (ui
`Segmented` links «Secciones de Nutrición» inside `div.nutrition-segments` for its margin) and
`LabelManager.tsx` (carved list `Card` as `ol` with the `<strong>` names, `Field` «Nuevo nombre de
…», secondary «Renombrar» and «Cancelar», primary «Guardar», quiet `IconButton`s «Subir …» and
«Bajar …» with arrow icons, danger «Eliminar» named «Eliminar …», the add `Field` «Nueva comida»
with «Añadir comida», the error `Callout`). Their rules in `nutrition.css` follow decisions 7, 11
and 11a, with the summary's pinned rules and the `.nutrition-summary-toggle` 768 px block, and
`tgt-target.test.tsx` line 246 changes as listed. This phase also carries out decision 11a in
full: it deletes the two old 44 px rules (and the dead `.nutrition-primary` and
`.nutrition-summary-link`), adds `.nutrition-recipe-list a, .nutrition-attribution a` (44 px,
`padding-inline: var(--space-md)`) and the 44 px `.nutrition-strip a` days, and revises
`nav.test.tsx` `the_interactive_controls_reach_44_px` as listed, so `nav.test.tsx` passes at the
end of this phase. Tests: `nut-day`, `nut-entries`, `nut-labels`,
`tgt-target`, the Día parts of `rec-recipes` and `nav.test.tsx` keep passing.

## Phase objetivo

Objetivo. Rebuild `Objetivo.tsx` (error `Callout`, «Objetivo activo» as a carved `Card` section
with the kcal in Fraunces and the pinned «kcal · P · C · G» text and «Definido por ti · Desde el
…», the coherence warning as a caution `Callout` in a `role="status"` wrapper), `TargetForm.tsx`
(form «Editar objetivo» in a carved panel, five `NumberField`s with their labels and errors, the
error `Callout`, the primary «Guardar objetivo») and `TargetHistory.tsx` (carved list `Card` as
`ol`, rows of three spans with «Activo» as a positive `Badge`). `nutrition.css` keeps
`.nutrition-target-form` (layout), `.nutrition-target-history li` and its single 767 px block;
`tgt-target.test.tsx` line 271 changes as listed. Tests: `tgt-target`, `acc`.

## Phase recipes

Recetas. Rebuild `RecipeList.tsx` (primary `ButtonLink` «Crear receta», error `Callout`, carved
empty state, carved list `Card` inside `div.nutrition-recipe-list` — the class of the 44 px name links of decision 11a, since `Card` takes no class — whose rows keep the name link first), `RecipeDetail.tsx` (carved
value `Card`s «Por ración» and «Lote completo», the carved ingredients list, actions of decision 2
with the inline confirmation of decision 3, `RecipeLogSheet` kept) and `RecipeEditor.tsx` (the
carved step track of decision 5, `Field` «Nombre», `NumberField` «Raciones», `Field` «Buscar
ingrediente», the carved results with secondary «Añadir …», ingredient rows with `NumberField`
«Cantidad de …», `Select` «Unidad de …» and tertiary «Quitar …», the carved preview region, the
secondary «Atrás» and the primary «Continuar» and «Guardar receta»). `RecipeLogSheet.tsx` keeps
its ui `Sheet`; only its preview paragraph's class gets a carved look in `nutrition.css`. `nutrition.css` keeps the exact 767
px recipe rules. Tests: `rec-recipes`, `acc`, `off` (`a_copy_cannot_be_a_recipe_ingredient`).

## Phase add-food

Añadir alimento. Rebuild `AddFood.tsx` (decision 8: `Segmented` and `Tabs`; the future `Callout`;
the error `Callout` with «Volver a cargar»; the assistant proposal review with its alert as a
caution `Callout` with `role="alert"`, the match rows with secondary «Ya está guardada» and danger
«Eliminar del día», secondary «Reintentar notificación»; the saved copy as a carved `Card` section
«Copia guardada» with the primary «Añadir al día» and secondary «Ver mi copia»), `FoodSearch.tsx`
(`Field` «Buscar alimento», results as `ListRow`s in a carved list with «Elegir alimento», «Ver
detalle» and the inline delete, the error `Callout` with «Reintentar búsqueda», kcal formatted),
`FoodDetail.tsx` and `OffProductDetail.tsx` (carved `Card` sections with the tertiary «Volver», the
values `dl`, the caution `Badge`s, the attribution, the error `Callout` and the actions of decision
2), `FoodForm.tsx`, `QuickEntry.tsx`, `QuantityStep.tsx` and `OffCopyForm.tsx` (decision 4, carved
form panels, the primary submit; the quick-entry warning as a caution `Callout` in its `role="status"`
wrapper with the secondary `ButtonLink` «Volver al día»; the quantity preview as one text line),
`OffSearch.tsx` (decision 10, the per-field format errors of decision 4, primary «Buscar», secondary
«Buscar código», «Escanear código» and «Ver más»; no new imports beyond `../ui`) and
`FoodAttribution.tsx` (unchanged markup). `ui.css` gains `flex-wrap: wrap` on `.ui-segmented,
.ui-tabs-list`. `nutrition.css` loses the dead `.nutrition-dialog*` rules and the modes, tabs and
button recipes and keeps `.nutrition-attribution a` and the `overflow-wrap` rule. In `off.test.tsx`:
the new `the_sources_are_tabs_and_the_ways_to_log_a_segmented_control` and the revision of
`the_search_screens_work_at_every_width_and_theme` as listed. Tests: `off`, `nut-foods`,
`nut-entries`, `acc`, `ai-actions`, `rec-recipes` (food deletion), `ui`, `ui-catalog`.

## Phase scanner

The scanner sheet (decision 9). `ScanSheet.tsx` gains the starting, running and failed phases, the
carved frame, the reticle, the starting status and the in-sheet failure with focus on «Escribir
código»; `OffSearch.tsx` stops closing the sheet on a camera failure and shows the kept reason only
while the sheet is closed; `nutrition.css` gains the frame, video, reticle and starting rules. In
`off.test.tsx`: the new `the_scanner_sheet_shows_its_states` and the revision of
`a_denied_camera_falls_back_to_typing` as listed. Every other scan test (`OFF-040` to `OFF-049` except OFF-046)
keeps passing unchanged, including the import and `canvas` checks of `OFF-041`.

## Phase lock

The lock and the DSN-026 contribution (the `nav.test.tsx` revision of decision 11a is done in phase
`day`). Delete the 19 T08 entries from `tests/consistency.test.ts`
(the list gains nothing; `nutrition/` has no violation left and no other file becomes stale) and add
`tests/nut-design.test.tsx` with `nutrition_follows_the_v3_recipes`. The final `nutrition.css`
passes decision 11 as a whole (`design-system`, `style-helper` and `consistency` tests). The T01
guard holds: app files are read only through the helper, and no string literal starts with
`app/` outside a helper call.
