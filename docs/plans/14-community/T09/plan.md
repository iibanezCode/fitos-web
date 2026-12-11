# T09 fitos-web: pin community-api after reporting is allowed with a block

Shared context. Addresses T02, T03 and T04 (implemented, not reopened). The web copy of `community-api` (lock b7232ea) is older than the agreement revision 608fd4b, which records decision D35 (review 2026-12-11): reporting stays allowed (201) when a block exists in either direction, as an exception to the 404 rule for blocked handles, and the contract mentions the 12-month audit retention. Text only: no API shape change the web consumes, so no app code changes. No persisted data, no migration.

Audit: `tests/com.test.tsx` line 149, in `a_request_notifies_the_recipient`, is the only assertion pinning the community-api revision (`revision: b7232ea4...` in `contracts.lock`). Other assertions only check that `contracts/community-api.md` contains route or type strings (`friend_request_received`, `PUT /community/profile`, `GET /community/profiles/{handle}`, `POST /community/reports`), which remain in the new text.

Impact and regression: contract markdown, lock and one assertion. Full vitest suite, `npx tsc --noEmit` and `npx next build` must pass. Regression: NAV-R01 and SYS-003, covered by the existing suite. Manual width/zoom checks belong to delivery.

## Phase contracts

Copy `contracts/community-api.md` from fitos-docs at 608fd4b and update `contracts.lock` through the helper's contract sync at implementation (triggered by the contract points of the cases; never by hand). Then repin the revision assertion in `a_request_notifies_the_recipient` to the full 608fd4b sha. Independent of any other phase.

Task parts, all by existing automated tests, no test added; each case maps to the test named after its title (COM-053 also carries the revision pin):
- NAV-018, NAV-019, NAV-020: top bar, Hoy without social card, widths, in `tests/nav.test.ts`.
- COM-053, COM-057, COM-058: notification, bell count, grouped page.
- COM-006, COM-012, COM-062 to COM-068, COM-076: profile, visibility, friend view, Comunidad screens.
- COM-024, COM-028, COM-030, COM-034: friend requests and friendship.
- COM-041, COM-069: blocks.
- COM-042, COM-070: reports.
- COM-071, COM-072, COM-073: public page.
