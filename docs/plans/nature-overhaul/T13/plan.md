# Plan T13 (fitos-web): Auth, onboarding and Cuenta on the shared components

Proposal `nature-overhaul` (frozen), base `092d573` (develop with web T01–T12 integrated). Case: DSN-031 (DSN-R10, manual; this task adds its automated contribution). Sources:
DESIGN.md v3.0 («Identity and Metadata», «Component layer», «Buttons», «Cards», «Inputs and forms»,
«Badges, chips, and status», «Feedback», «8. Privacy and settings»), decisions D02 (theme kept,
ACC-R03), D06, D16 (auth and onboarding: visual work only, G9), D20, D22, `INVENTARIO.md` §0 and
`detalle-1-shell-auth-cuenta.md` §3–4, the T04–T12 plans and notes, and the product owner's dead-CSS
rule of 2026-12-13 (dead CSS that tests read is deleted by the screen task, revising the tests).

No persisted data, backend or contract change (`changes_data: false`). No new product copy: every
text comes from the current auth and account code. No concept (DSN-031 has none). The Docker stack
is not touched. No prototype: code, tests, specs and inventory were read.

## Audit (base 092d573)

- **Routes.** `/login`, `/registro`, `/forgot-password`, `/reset-password`, `/verify-email` and
  `/onboarding` render `AuthFrame` (`header.auth-brand` with the mark, eyebrow, h1, intro, card);
  `/app/ajustes` (menu, `SignOut`) and its four screens (`ProfileForm`, `Preferences`, `Security`,
  `DataPrivacy`, all through `SettingsFrame`); `SessionGuard` wraps the app shell. Route files do
  not change.
- **Lock.** 14 T13 entries: `auth/{ForgotPassword, LoginForm, RegisterForm, ResetPassword,
  SessionGuard, VerifyEmail}.tsx`, `auth/auth.css`, `account/{Onboarding, Preferences, ProfileForm,
  Security, SettingsFrame}.tsx`, `account/account.css`, `account/onboarding.css` (raw buttons,
  inputs, selects and radios; control rules in three stylesheets; `.auth-button` drawn as a button on
  a link; T06's `.account button:not(.ui-button)` and `[role="alert"]:not(.ui-callout)`).
- **Defects against DSN-R10.** Flat bordered cards (auth card, Ajustes forms, `ul` with browser
  padding); three copies of the input and button recipe (48 px vs 44 px in the same card); every
  Ajustes button primary; `.auth-main p` turns errors and help grey; `.account h1` and `.auth-main h1`
  outside the type scale; fieldset with the native groove border; disabled privacy rows that look
  active; SessionGuard error with a native button; `→` as a text glyph.
- **Pins that drive the markup.** `auth-design`: ForgotPassword has a `role="alert"` on first render.
  `settings-a11y`: the onboarding name's `aria-describedby` is one id whose element is the alert;
  ProfileForm has exactly one status, `aria-live="polite"`. `privacy`: each unavailable label's
  parent has `aria-disabled` and no control; two links. `onboarding`/`security`: the pending submit
  is `disabled`; `register`: the pending name «Creando cuenta…». `security`: one «Cerrar sesión»
  button per other session, «Esta sesión» text. `settings`/`shell.test`: the menu links read Perfil,
  Preferencias, Seguridad y sesiones, Datos y privacidad, and in the shell they and «Cerrar sesión»
  are the only controls. `nav.test.tsx`: `header.auth-brand` holds the only mark; `.account a`,
  `.account-menu a` 44 px; `off`/`nav`: `.account .account-attribution-links a` exact; `shell.test`:
  `.account-menu` and `.account .account-menu a` rules.

## Decisions

1. **Buttons.** Every raw button is `Button`. One primary per card: the submit of each auth form
   («Iniciar sesión», «Crear cuenta», «Enviar instrucciones», «Guardar contraseña», «Reenviar
   enlace»), «Continuar a Hoy», «Guardar perfil», «Guardar preferencias», «Cambiar contraseña»; auth
   actions are `wide` (full width, 48 px, as today), Ajustes actions keep their width. The other
   session's «Cerrar sesión» is secondary (no confirmation, as specified). Pending follows T09: the
   button is `disabled` with today's pending label (pinned `.disabled` and «Creando cuenta…»).
2. **Links.** `.auth-button` links become primary wide `ButtonLink`s («Solicitar otro enlace», «Ir a
   iniciar sesión», onboarding «Ir a Hoy»); the secondary auth links («¿Has olvidado tu contraseña?»,
   «Crear cuenta», «Iniciar sesión», «Volver a iniciar sesión») are tertiary `ButtonLink`s after their
   sentence (product owner, Q4, 2026-12-13); «Iniciar sesión» after a 401 is a secondary `ButtonLink` in the error `Callout`.
3. **Cards.** `AuthFrame`'s card is a carved `Card` inside `div.auth-card`; each Ajustes form is a
   carved `Card` (Security: the password form; the sessions list is `Card as="ul"` of `ListRow`s);
   DataPrivacy's rows and attribution are two carved `Card`s. Nothing carved is nested: a `Callout`
   (carved) is never inside a `Card` — see decision 5 for where each one is placed.
4. **Fields.** `Field` (email, password, name, the read-only «Idioma»), `Select` (zona horaria,
   unidades), `RadioGroup` «Tema». Hints through `hint` («Usa al menos 12 caracteres.»). Field-level
   errors through `error`: the onboarding name, Register and Reset passwords (today the error is the
   password's description), Security split by code (wrong current password on «Contraseña actual»,
   too short on «Nueva contraseña»).
4a. **Shared field wiring (T10, already on develop).** `Field`, `Select`, `Textarea` and `NumberField`
   keep a caller's `aria-describedby` (caller ids first, then unit, hint, error) and take an `errorId`;
   the error is the alert's own text. T13 only uses it, no change to `Field.tsx`: the login password
   points at the form error region `div#login-error.auth-feedback` (after the card, decision 5); the
   profile name carries `error` with `errorId="profile-error"` and the time zone select points at the
   same id through `aria-describedby`, so one alert serves both (blank-name and 422 messages, as today).
5. **Feedback, outside the cards.** Errors and notices are `Callout`s placed beside a `Card`, never
   inside one (DSN-R10, DSN-R04). `AuthFrame` gets a `feedback` slot rendered right after the card
   (`div.auth-feedback`); a screen with no card (onboarding session error and saved) passes no children
   and the card is omitted. The region keeps its id and its `role="alert"` (so `aria-describedby=
   "login-error"` resolves, and `auth-design` finds an alert on ForgotPassword's first render, empty
   until an error); the `Callout` inside it carries no role of its own, so one alert is announced.
   Used by login, forgot, verify resend, register (form error; check-your-email error and the resend
   status), onboarding (the name's server error, the session error with a secondary «Volver a
   intentar», and the saved view: an info `Callout` «Todo listo» with «Ir a Hoy» as a primary
   `ButtonLink` in `role="status"`). In Ajustes, `AccountFeedback` (error `Callout` `alert` with the
   optional secondary retry «Volver a cargar ajustes» / «Volver a cargar sesiones») and the list error
   render above the form or list `Card`, as T12 did for Requests and Blocked; field-level errors stay
   in the `Field`. Saved notices are an info `Callout` inside the existing `role="status"` of
   `SettingsFrame`, which is after the cards (no Toast; product owner, Q2, 2026-12-13). SessionGuard's
   error is an error `Callout` `alert` with a primary «Volver a intentar» (whole-page error, as
   `app/app/error.tsx`; Q3, accepted by the orchestrator) in `div.auth-guard` (styled in `auth.css`,
   imported by `SessionGuard`). Loading texts stay (skeletons are T14).
6. **Rows and status.** Open sessions are `ListRow`s of a `Card as="ul"`: title the device, detail the
   date, `action` a `positive` `Badge` «Esta sesión» on the current one or the secondary «Cerrar
   sesión» `Button` on the others. «Todavía no disponible» is a `neutral` `Badge`. **DSN-R04
   deviation:** DataPrivacy's four rows stay raw `div.account-row[aria-disabled]` (inside one carved
   `Card`, divided by `border-subtle`) because `privacy.test.tsx` (unchanged) reads each label's
   `parentElement` for `aria-disabled` and no control, which a `ListRow` (`li > div > span`) breaks.
   Listed in the fitos-docs finding.
7. **Ajustes menu** (product owner, Q1, 2026-12-13; DSN-R04 «list rows only from app/ui»): `Card
   as="ul"` with four `ListRow href` (chevron instead of `→`) inside the same `nav`; `.account-menu*`
   deleted.
8. **Read-only field** (product owner, Q5, 2026-12-13). `ui.css` gains `.ui-control[readonly]` (muted
   fill, no carved shadow, `text-primary`) with a catalog specimen («Solo lectura», a catalog label);
   today's `.account input[readonly]` goes. After the plan closes and before implementing, a
   non-blocking fitos-docs finding records the read-only state missing from DESIGN «Inputs and forms».
9. **Identity.** Auth screens keep the compact mark (DSN-019; T06 recorded the DESIGN «Identity»
   mismatch).
10. **CSS** (D06, lock). One declaration per line, layout only (no control, `.ui-*` or `outline`
    selector, no descendant `p` colour, type from the base scale, widths in rem). `auth.css` keeps:
    `.auth-page`, `.auth-brand` and `.auth-brand .logo-mark`, `.auth-main`, `.auth-eyebrow` (colour
    `action-text`), `.auth-intro`, `.auth-card`, `.auth-feedback`, `.auth-guard`, `.auth-links` and a
    narrow-screen query. `account.css` keeps: `.account`, `.account-section`, `.account-row`,
    `.account-attribution`, `.account-attribution p`, `.account-attribution-links` and its two pinned
    `a` rules, `.account-sign-out` and the 1024 px query. `onboarding.css` is deleted.
11. **Dead CSS** (product owner, 2026-12-13): the input, button, label, fieldset, alert, invalid,
    focus and readonly rules; `.auth-button`, `.auth-error`, `.account-choice`, `.account-card`,
    `.account-actions`, `.account-menu*` (Q1), and `.account a` (it would restyle ButtonLinks: (0,1,1)
    over `.ui-button`). The attribution links keep their pinned rule and get their text-link padding
    in a second rule with the same selector.
12. **Lock.** The 14 T13 entries leave; none added.

### Pinned assertions that change (names unchanged; each new check is at least as strong; those that fail at base are marked)

1. `shell.test.tsx` `the_shell_and_ajustes_follow_the_v3_recipes` 123–125 (`.account-menu` and
   `.account .account-menu a` rules) → the menu is a `ul.ui-card.ui-card--carved` of four
   `li.ui-list-row--link` inside `nav` «Secciones de ajustes»; `ui.css` `.ui-card--carved` is
   `surface-card` + `--shadow-carved` with no border and `.ui-list-row-link` is flex with `color:
   inherit`; account.css has no `.account-menu`. Forced by DSN-R04 and the dead-CSS rule (Q1). Fails
   at base on the rendered `ul.ui-card` and the missing `.account-menu`; the `ui.css` rule checks
   already hold at base and keep the recipe pinned.
2. `nav.test.tsx` `the_interactive_controls_reach_44_px`: 349/354 `.account a` (44 px text link) →
   `.account .account-attribution-links a` as a text link (44 px and `--space-md` padding) and
   account.css styles no other `a`; 356 `.account-menu a` 44 px → the rendered menu links are
   `.ui-list-row-link` and `ui.css` gives them `min-height: 52px`. Forced by the dead-CSS rule (Q1,
   decision 11). Fails at base on the rendered links and the second attribution rule; the 52 px
   rule already holds.
3. `nav.test.tsx` `cerrar_sesion_lives_at_the_end_of_ajustes` 618–623 (every account.css selector on
   a `button` carries `:not(.ui-button)` and every `[role=alert]` one `:not(.ui-callout)`): with those
   rules deleted the loop would check nothing. It becomes: account.css has no selector on a control or
   an alert (`button`, `input`, `select`, `textarea`, `[role=alert]`, `[aria-invalid]`,
   `:focus-visible`); and, with tokens, `ui.css` and account.css injected (`injectStyles`), the
   rendered «Cerrar sesión» inside the Ajustes layout's `div.account` computes the secondary recipe (`--surface-raised` fill,
   `--shadow-raised-sm`, `text-primary`) and the failure `Callout` computes `--surface-card` with
   `--shadow-carved`, i.e. nothing in account.css reaches them. Fails at base (`.account
   button:not(.ui-button)` is a button selector, and `account.css` styles `[aria-invalid]`). Forced by the dead-CSS rule (decision 11).
4. `consistency.test.ts` `every_exception_names_its_task` (frozen DSN-008): the line
   `expect(listed.length).toBeGreaterThan(0)` is removed in phase `cuenta`, which deletes the last
   five entries (T10–T12 have removed theirs; T13 holds the last 14, `auth` leaves 5). Forced by
   DSN-009 and D17 (the list ends empty). The rest of the test still checks the real list (sorted,
   `audit` clean: nothing unlisted, missing, shared, stale or unowned) and its fixtures, so an
   unlisted violation still fails it; `EXCEPTIONS` stays as an empty typed map for T14.

### New tests

- `tests/auth-cuenta-design.test.tsx` (owned, DSN-031 contribution):
  `auth_onboarding_and_cuenta_follow_the_v3_recipes` — renders login (with an error), registro (form
  with error; check-your-email), forgot (form; done), reset (form with error; expired; done), verify
  (verified; expired), onboarding (field error; session error; saved), SessionGuard's error, Ajustes,
  Perfil, Preferencias, Seguridad (sessions, a field error and a list error) and Datos y privacidad:
  no raw control outside `ui-*`; the named primaries and at most one per card; cards carved, none
  nested and **no `Callout` inside a `Card`**; one `role="alert"` per error (region and `Callout`
  never both); fields `.ui-control` (rule with the `border-strong` outline and `--shadow-carved-sm`),
  primary with `--shadow-halo`; the mark in `header.auth-brand`; sessions are `ListRow`s with the
  «Esta sesión» `Badge`; every link a `ui-button` or a menu or attribution link; `auth.css` and
  `account.css` as decision 10 (the listed selectors only, text roles only, no `surface-sunken`, no
  `.ui-`, no outline, no control selector, no px width over 390, one declaration per line) and
  `onboarding.css` gone; `.ui-control[readonly]` muted. T01 guard: every stylesheet is read through
  `readCss`/`injectStyles` and every source through `readSource`, with the `app/` path built inside the
  call; no `app/...` literal elsewhere. Fails at base (raw controls, flat cards, errors in cards).
- `consistency.test.ts`: the 14 entries removed.

## Impact and regression

Visible change on the six public auth screens, onboarding, the SessionGuard error and the five
Ajustes screens; `ui.css` gains one read-only rule. Implementation runs `implement … --full-suite`,
`npx tsc --noEmit` and a production build (no `next start` smoke, product-owner rule), and shows the
new and revised tests that fail at base failing against the base `app/`. Regression: AUT, ACC and NAV web tests (aut, register, recovery, verify, auth-design,
onboarding, session, settings, settings-a11y, profile, preferences, security, privacy,
profile-provider, acc, theme, nav, shell, off), DSN-R04 lock, DSN-003/DSN-006, the catalog.

## Phase auth

`AuthFrame`, `LoginForm`, `RegisterForm`, `ForgotPassword`, `ResetPassword`, `VerifyEmail`,
`SessionGuard`, `Onboarding` and `auth.css` (decisions 1–5, 9–11); `onboarding.css` deleted; the 9 auth and onboarding lock
entries removed.

## Phase cuenta

`SettingsFrame` (`AccountFeedback` with retry, `ProfileGate`, the status notice), `ProfileForm`,
`Preferences`, `Security`, `DataPrivacy`, the Ajustes index (`app/app/ajustes/page.tsx`: menu),
`account.css`, `ui.css` `.ui-control[readonly]` and its catalog specimen (decisions 1–8, 10–11); the
four pinned revisions (including the non-empty-list line of `every_exception_names_its_task`); the
5 remaining lock entries removed, leaving the list empty.

## Phase design

`tests/auth-cuenta-design.test.tsx` (the DSN-031 contribution).

## Product owner's answers (2026-12-13, recorded as decisions above)

- **Q1** Ajustes menu as `Card as="ul"` + `ListRow href`, `.account-menu*` deleted, `shell.test.tsx`
  123–125 and `nav.test.tsx` 356 revised (decision 7, pinned revisions 1–2).
- **Q2** Saved notices as an info `Callout` inside the existing status; no Toast (decision 5).
- **Q3** (accepted by the orchestrator) SessionGuard «Volver a intentar» primary as a whole-page
  error; in-card retries secondary per DESIGN «Feedback» (decision 5).
- **Q4** Secondary auth links as tertiary `ButtonLink`s (decision 2).
- **Q5** `.ui-control[readonly]` in `ui.css` with a catalog specimen, and a non-blocking fitos-docs
  finding after the plan closes (decision 8).
