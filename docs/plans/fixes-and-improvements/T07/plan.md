# Plan T07 (fitos-web): the Solicitudes recibidas row keeps its handle and its date legible at 768 px

Cases: TRP-034, TRP-020, COM-069, COM-070, COM-080, COM-076, COM-081 (all the cases of T06). T07 adapts the integrated T06; only COM-076 changes. No new concept, no new token, no API or contract change, no persisted data (`changes_data: false`). COM-076, TRP-034 and TRP-020 are manual and executed at delivery; COM-076 gets an automated contribution that reads the markup and the CSS source, because jsdom has no layout.

## Audit (pinned code, measured defect)

- `Requests.tsx` renders each received request as `<li><div>handle + date</div><button>Aceptar</button><button>Rechazar</button></li>`.
- `.community-screen .community-list li` is `display:flex; flex-wrap:wrap`, but the text `div` is `flex: 1; min-width: 0`. With `flex-basis: 0` and `min-width: 0` the div's hypothetical size is 0, so the two buttons always fit on the first flex line and the line never wraps; the div takes whatever is left. At 768 px the Comunidad grid has two columns, so the card is narrow and the div ends up 57 px wide: «@rq_corto» is clipped by the `.community-list .community-handle` ellipsis and the date `Recibida el 12/12/2026` breaks into four lines through `.community-list li > div { overflow-wrap: anywhere }`.
- The friend row (grid) and the handles unbroken in Amigos and Bloqueados are not affected by this and are not touched.

## Decisions

1. Row (request-row). The text column gets a real floor, so the wrapping that already exists takes effect: for the request rows `.community-screen .community-list li.community-request > div { flex: 1 1 12rem; min-width: min(12rem, 100%); }`. The hypothetical size of the column is at least 12rem (192 px, enough for «Recibida el 12/12/2026»), so when the container is narrower than column plus buttons the buttons wrap under the text instead of squeezing it; `min(…, 100%)` stops it from overflowing a container narrower than 12rem (200% zoom, 360 px). This holds by construction at any width, not only at 768 px: the column is either ≥ 12rem or the full line.
2. Date. The date span gets the class `community-date` with `white-space: nowrap; overflow-wrap: normal`, so it is one line (and, when the column is the full line, it is still one line). The handle keeps its existing `.community-list .community-handle` rule: it is shown in full when it fits in the column and is shortened with an ellipsis (and `title`) only when it does not.
3. Scope. `Requests.tsx` adds `community-request` to the `<li>` of both lists (received and sent, same structure) and `community-date` to the two date spans. Rules are scoped to those classes so Amigos, Bloqueados and Miembros keep their rules. The buttons already have `min-height: 44px`; the wrapped buttons stay in the li's flex row (`gap` keeps them apart) and keep DOM order = visual order for focus.

## Phase request-row

Files: `Requests.tsx`, `community.css`, `tests/com.test.tsx`. `comunidad_works_at_every_width_and_theme` keeps its name and additionally asserts: the CSS rule for `li.community-request > div` with `flex: 1 1 12rem` and `min-width: min(12rem, 100%)`; the `.community-date` rule with `white-space: nowrap`; the existing no-`anywhere`-on-handle and existing T06 assertions unchanged; and, rendering `Requests` with the handle `rq_corto`, that each `li` has the class `community-request`, the date span has `community-date` and the handle strong keeps `community-handle` with the full text and title. The other six case tests keep their names and pass unchanged.

Not measurable here: the real widths of the text column, the wrapping of the buttons and the ellipsis at 1280, 768, 640, 390 and 360 px; COM-076 checks them at delivery.

## Impact and regression

Single phase, CSS plus two class names; Amigos, Bloqueados, the sheets, the avatar and the own public page are untouched. The full web suite, `npm run typecheck` and lint must pass. No persisted data, so no existing-data test applies.
