# T01 fitos-web: Design concept for the chat with an action card

## Audit

Proposal `12bc-ai-assistant-minimum` assigns this task one case, AIA-040: the Asistente concept meets the design gates at 390 and 1280 px in light and dark, reuses the shell patterns, shows the empty, loading, degraded, off and action card states, and is listed in `DESIGN.md` `generatedConcepts` with an acceptance date before the chat UI task (web T02) starts. D15 asks for one concept; D29 makes the concept the first web task so that the NUT-029 outcome of 10a is not repeated.

The pinned code has `docs/design/concepts/01` and `docs/design/concepts/10a`, each with a `manifest.json` and self-contained HTML pages that link `app/design/tokens.css` and `app/design/scale.css` and use no hex colors. `tests/design-gates.test.ts` holds a `checkConcepts(root, screens)` helper that hard-codes the states `["empty","loading","error","saved"]`. The shell (`app/shell/TopBar.tsx`, `destinations.ts`) has four tabs and a top bar with the title and a profile link.

## Decisions (agreed with the product owner)

1. **States per concept.** `checkConcepts` gains a third argument with the expected states, defaulting to `["empty","loading","error","saved"]`. The assertion stays `expect(item.states).toEqual(expected)`, so a manifest edit cannot silently change the states of 01 or 10a, whose calls keep the default and their test names. The 12bc call passes `["empty","loading","degraded","off","action_card"]`, and the helper then iterates `item.states`.
2. **One concept.** `concept-01` with screen `asistente`, the chat at `/app/asistente`. No second concept (D15).
3. **Action card variants.** The `action_card` state draws both `log_meal` (found foods, listed unmatched items, asked-for label or day) and `create_routine` (resolved exercises, listed and left-out ones), each with Revisar and Descartar (D10, D24).
4. **Conversation list and deletion.** The conversation list (title of up to 60 characters, date of the last message, delete with confirmation, no rename or search, D35) and the delete confirmation are drawn inside the `action_card` state, which is the populated one. Beside the list column at 1280 px and as a section above the chat at 390 px.
5. **Top bar button.** The shell top bar shows an Asistente button at every size, independent of the flag (D27, D18); the concept draws it next to the profile link. The `off` state keeps it visible and shows the explanation with the input disabled; `degraded` shows the constant Spanish message and a retry.
6. **Copy** in Spanish. No health claims and no figures outside the turn's list are invented in the examples; the figures shown carry the "calculado por el servidor" list (D08, D22).
7. **Manifest deviations** are two entries and each one contains the text `DESIGN.md`, as the helper requires: one that `DESIGN.md` `generatedConcepts` must register the concept from fitos-docs, and one that the D27 top bar button deviates from the entry points in `DESIGN.md` and `docs/member-global-surfaces.md`.
8. **Acceptance.** AIA-040 is manual in the product: the product owner accepts the concept and fitos-docs records the date in `DESIGN.md`. That edit belongs to fitos-docs and is not part of this plan. The automated gate test is a supplementary part: the frozen point for AIA-040 is manual, so the manual review at 390 and 1280 px in light and dark and the `DESIGN.md` date stay open for delivery, and the case is not verified by the gate test alone. Web T02 does not start until the date is recorded (D29).
9. **Test identities (D16).** Web `classname` is the test file path and `name` the title in snake case: `tests/design-gates.test.ts`, `the_assistant_concept_meets_the_design_gates`.

## Impact and regression

New files: the 12bc manifest and concept. The only existing file that changes is `tests/design-gates.test.ts`, whose helper gains a per-manifest states expectation. No application code, route, shell or stylesheet changes. Regression: NUT-029 (the 10a concepts still pass the gates through the same helper) and SYS-003.

## Persisted data

Every phase declares `changes_data: false`. No migration, browser storage or server change.

## Phase gate-states

Add a third parameter `states` to `checkConcepts`, defaulting to `["empty","loading","error","saved"]`, keep `expect(item.states).toEqual(states)` and iterate `states`, keep the one-panel-per-state and distinct-text checks, and keep the auth and logger special cases. The 01 and 10a manifests already declare their four states, so their tests pass without edits.

Source path: `tests/design-gates.test.ts`. Tests: the two existing gate tests stay green, which proves the generalization preserved them.

## Phase assistant-concept

Draw `docs/design/concepts/12bc/concept-01.html` following the layout of the 10a concepts (tokens and scale CSS, lateral and bottom navigation with the aria labels the gate expects, review controls for states and themes, no hex colors, `lang="es"`), and register it in `manifest.json` with id `concept-01`, screen `asistente`, viewports 390 and 1280, themes light and dark, the five states and the deviations of decision 7.

Panels: `empty` (no conversations, three example prompts, enabled input), `loading` (user message with the assistant thinking and the input blocked while a turn is in flight, D33), `degraded` (constant message with retry), `off` (assistant disabled explanation, input disabled, distinguishing off from not configured per D18) and `action_card` (conversation list, delete confirmation, a reply with its figures list and both action cards).

Add `the_assistant_concept_meets_the_design_gates` to `tests/design-gates.test.ts`, calling the helper with root `docs/design/concepts/12bc/` and screens `["asistente"]`, and asserting in the concept that the top bar contains a link or button with `aria-label="Asistente"`, the `off` panel contains an `input` or `textarea` with the `disabled` attribute, and the `action_card` panel contains elements with `data-action="log_meal"` and `data-action="create_routine"`, each holding a Revisar and a Descartar button.

Source paths: `docs/design/concepts/12bc/manifest.json`, `docs/design/concepts/12bc/concept-01.html`, `tests/design-gates.test.ts`.
