# Plan 05-routine-lifecycle T02 (fitos-web)

# Shared context

T02 addresses T01 (fitos-web). The delivery v0.5.0 manual test of RTN-019 found that the confirm button of the delete dialog is unreadable: its text colour equals its background in light (rgb(186,26,26)) and dark (rgb(255,180,171)), at 1280, 768 and 390 px. T02 fixes that and adds an automated regression test. The proposal review added T02 with all seven T01 web cases (RTN-010, 011, 013, 014, 017, 018, 019) so that T01 stays an applicable dependency.

**Audit of the code at base fe999de**
- `app/routines/RoutineDeleteDialog.tsx:21` renders the confirm button as `<button className="routine-danger">` inside `<div className="routine-actions">` inside a `<dialog className="routine-discard routine-delete">`.
- `app/routines/routines.css:23` `.routines button.routine-danger, .routines .routine-actions > button.routine-danger { border-color: var(--danger); color: var(--danger); }` has two selectors with specificity (0,2,1) and (0,3,1); for the confirm button the winning one is (0,3,1).
- `app/routines/routines.css:24` `.routines .routine-delete .routine-danger { background: var(--danger); border-color: var(--danger); color: var(--on-action); }` has specificity (0,3,0), so line 23 wins on `color` and the label takes the danger colour over the danger background. Line 23 also styles the detail button `Eliminar` (outlined danger text on a card background); line 24 does not match it because it is not inside `.routine-delete`, and line 23 is not changed.
- jsdom 31.0.1 (installed in the worktree) sorts cascaded declarations by origin, layer, specificity and then order (`node_modules/jsdom/lib/jsdom/living/css/resolve.js`), so `getComputedStyle` can reproduce the defect. Vitest does not inject imported CSS, so the test must read `app/routines/routines.css` and `app/design/tokens.css` as text and inject them into a `<style>` element (CSS-as-text tests are an existing pattern, e.g. tests/tgt-target.test.tsx).
- All the T01 tests that the other cases link already exist in `tests/rtn-lifecycle.test.tsx` and pass at base.

**Decisions**
- Scope fixed by Igor: T02 fitos-web, seven cases, plus a regression test.
- Fix: raise the specificity of the confirm button rule, not the removal of line 23, so the detail button keeps its outlined style. New selector `.routines .routine-delete .routine-actions > button.routine-danger` for line 24 (0,4,1, above 0,3,1). No colours or tokens change.
- Test approach: computed styles in jsdom with the real CSS injected (see audit); the contract is resolved colours per theme, not token names. Single phase.

**Impact**: CSS only; no component, API, contract or persisted-data change. The detail page button `Eliminar` keeps its style. Backend is untouched.

**Regression**: RTN-010, RTN-011, RTN-013, RTN-014, RTN-017, RTN-018, RTN-019 (suite `default`, the whole web suite).

## Phase delete_confirm_contrast

Goal: in `app/routines/routines.css` change the selector of the confirm rule (line 24) to `.routines .routine-delete .routine-actions > button.routine-danger` so that its `color: var(--on-action)` wins over line 23; keep its declarations (its `border-color: var(--danger)` equals line 23's, so the border does not change). In `tests/rtn-lifecycle.test.tsx` add `the_delete_confirm_button_text_is_legible_in_both_themes`: read `app/design/tokens.css` and `app/routines/routines.css`, inject both into a `<style>` element of the jsdom document, render `RoutineDeleteDialog` inside `<section class="routines">` and, for the light theme (`.light` on the root) and the dark theme (`.dark` on the root), assert on the confirm button that the resolved `color` differs from the resolved `background-color` and that their contrast ratio is at least 4.5. If jsdom cannot resolve `var()` for a property, the test replaces the tokens with the literals of the matching tokens.css block before injecting. The `:root` default block equals the light block, so both themes are covered.

Verification: the new test fails on the current CSS (line 23 wins with `var(--danger)`) and passes after the fix; the full suite stays green. The manual RTN-019 check is repeated at delivery.

Task parts: RTN-010 (manual at delivery, minimum task contribution) and RTN-017 link `the_detail_offers_the_actions_of_the_routine_state`; RTN-011 `duplicating_calls_the_api_and_opens_the_copy`; RTN-013 `an_archived_routine_error_is_shown_without_changes`; RTN-014 `deleting_calls_the_api_and_returns_to_the_list`; RTN-018 `archived_routines_have_their_own_view`; all existing T01 tests that keep passing. RTN-019 links the new regression test, as the task's own automated evidence of the legibility fix; the case itself remains manual at delivery.
