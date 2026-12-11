# 14-community T03 fitos-web: Comunidad screen

## Audit and context

- Base: `develop` of fitos-web with T01 (concepts 14) and T02 (top bar button to `/app/comunidad`, bell, `/app/notificaciones`, `app/community/{notifications,UnreadCount,Bell,NotificationsPage}.tsx`, `community.css`) integrated. `/app/comunidad` has no route yet (404). `contracts/community-api.md` and `contracts.lock` already pin `community-api` at `b7232ea4` (includes the corrected `invalid_handle` body with `reason`) and equal the fitos-docs copy, so no contract change is needed.
- Sources: contract `community-api` (Handles, Own profile and visibility, Friend requests and friendships); decisions D05, D17-D20, D22-D24, D32, D33; concepts `docs/design/concepts/14/concept-01.html` (profile, handle, privacy, preview) and `concept-02.html` (friends, requests, add form). Their acceptance is pending: this task does not mark it nor edit `DESIGN.md`. The blocked list, block and report sheets of concept-02, and `/u/[handle]`, belong to T04 web and are not built; the IP limit is backend T08.
- Pattern to follow: `app/community/notifications.ts` (strict validators, `fitos_csrf` cookie sent as `X-CSRF-Token`, `credentials: same-origin`, `cache: no-store`, error with `code` and `status`) and `NotificationsPage.tsx` (status machine, `generation` ref against stale responses, `useProfile().profile.timezone` for dates). Styles go in `community.css` with design tokens only (no hex or rgb), 44 px targets, visible focus ring.
- Persisted data: none. No localStorage, cookies or migrations; every phase has `changes_data: false`.
- Regression: the shell mounts the same TopBar; no shell file is touched. `tests/nav.test.ts` runs with the profile phase.

## Local decisions

1. One page at `/app/comunidad` holds both concepts: profile, handle, privacy and preview (concept-01) and friends, add form and requests (concept-02), in a two-column grid from 768 px.
2. Preview buttons are «Como amigo» and «Como visitante» (concept-01 labels), not «Amigos»/«Público» as in the case wording; preview text: «Esto es exactamente lo que ve un amigo.» / «...un visitante.».
3. A stored `public` while `public_profile_enabled` is false is shown selected as «Amigos» with the note that it is shown only to friends (contract: it behaves as `friends`). `Público` is rendered disabled with the gate text and no promise of a date.
4. The handle change is not blocked on the client when `handle_available_from` is set: the text states the date and the server answers `handle_change_too_soon`, which is shown with its date. Dates use `es-ES` long format in the member timezone.
5. Each friend row has «Más acciones de @x» that reveals «Quitar amigo» (T04 will add Bloquear and Reportar there). Removal asks in a `role=dialog` sheet.
6. A 404 or 409 `not_pending` on accept, decline, cancel or remove is shown with a neutral message («Esta solicitud ya no está disponible») and the lists are reloaded; no outcome is revealed.
7. The add form lowercases, trims and drops a leading `@`; empty input shows a local message and sends nothing.
8. Friend and request lists load independently of the profile: a failing profile shows the page error with Reintentar; a failing list shows an error in its own section.

## Phase client

`app/community/api.ts`: `CommunityError {code, status, reason?, availableFrom?, retryAfterS?, scope?}` read from `{error:{code, reason, available_from, retry_after_s, scope}}`; strict validators for own profile, preview `{as, visible, profile}`, friend request `{id,status,to,created_at}`, requests lists, accept `{handle,since}`, friends `{items:[{handle,since,profile}]}`; functions `profile`, `saveProfile`, `setHandle`, `preview(as)`, `friends`, `requests`, `sendRequest`, `accept`, `decline`, `cancel`, `removeFriend`. Malformed 2xx bodies become `unexpected_error`; 204 answers are not parsed. Path segments are `encodeURIComponent`-ed. Task parts: COM-006 (consumer of the profile contract) and the shape checks of COM-024.

## Phase profile

`Comunidad.tsx` owns the loading, error, empty and saved states, loads profile, friends and requests and passes callbacks; `HandleForm.tsx` shows «Elige tu nombre de usuario» when `handle` is null (help: 3 to 30 characters, lowercase letters, digits, `_`, `-`, a letter first, changeable once every 30 days) or the identity card with initials avatar and a change form; `messages.ts` maps `invalid_handle` by `error.reason` (`length`, `format`, `reserved`), `handle_taken`, `handle_change_too_soon` («Podrás cambiarlo el 4 de febrero de 2026»), `rate_limited` («demasiados intentos» with `retry_after_s` when present) and unknown to a generic text, keeping the typed value; `Privacy.tsx` has the bio textarea (160 limit, `too_long` message) and one select per field, each saving at once with «Guardado» beside it, the gate notice and the chip «Privado» in the summary when all four are private; `Preview.tsx` fetches `preview?as=friend|public`, shows name, initials, bio, streak and sessions, or «Nadie ve nada todavía» with an action that moves focus to Privacidad, and refetches after each save. Cases: COM-063, COM-064, COM-067 (test `the_preview_shows_what_others_see` asserts the concept labels «Como amigo» and «Como visitante»). The page-level states test of COM-062 needs the friends area and so is linked to phase friends; this phase supplies the loading, error, saved and profile summary part of it.

## Phase friends

`AddFriend.tsx`: one text field, «Enviar solicitud», success «Solicitud enviada a @bea», per-answer messages for 404, `handle_required` (with a button to the handle form), `request_exists`, `request_incoming` (accept it in received requests), `already_friends`, `blocked`, `friend_limit`, `self_request`, `rate_limited` by `scope`, generic; no search or suggestions. `Requests.tsx`: «Solicitudes recibidas» with Aceptar and Rechazar and «Solicitudes enviadas» with Cancelar solicitud, only handle and date. `Friends.tsx`: ordered as returned, initials, display name when shared, `@handle`, streak and sessions only when present («No comparte datos» otherwise), no ranking; removal sheet «Quitar a @bea» saying both stop being friends and that @bea is not told, confirm sends DELETE, Cancelar and Escape send nothing. Cases: COM-062 (completed here with the empty friends area and add form), COM-024, COM-028, COM-030, COM-034, COM-065, COM-066, COM-068.

## Tests (tests/com.test.tsx, names equal the case titles in snake case)

Twelve tests with a fake `fetch` router that holds server state: the_profile_and_its_visibility_are_saved, a_friend_request_is_sent_by_handle, a_request_is_accepted_and_both_become_friends, a_sender_cancels_a_request, a_friend_is_removed_for_both, comunidad_shows_loading_empty_error_and_saved_states, the_handle_form_explains_each_failure, visibility_controls_save_and_explain_the_gate, adding_a_friend_explains_each_answer, requests_show_their_direction, the_preview_shows_what_others_see, removing_a_friend_asks_for_confirmation. Gate: full vitest suite, `npx tsc --noEmit`, `npx next build`. Layout at 390 and 1280 px, light and dark, and the concept acceptance are manual and stay with delivery.
