# T10 fitos-web: pin nutrition-api and food-search-api

Shared context. Addresses T07 (implemented, not reopened). The web copies of `nutrition-api` (lock 337f60c) and `food-search-api` (lock 4fa861d) are older than the agreement revisions: nutrition-api 4fa861d (sha f2e5b454...) and food-search-api 99667fe (sha 7125d79e..., text-only change stating the 503 body inside the error envelope). No behavior change, no persisted data, no migration. Notes N01/N02 (basis, unnamed product) are open product questions and are not touched.

Audit: tests that pin revisions are `tests/nutrition-api.test.ts` (two assertions on contracts.lock containing 337f60c, at lines 18 and 48, in `the_target_routes_and_the_day_target_follow_the_contract` and `the_recipe_routes_and_food_deletion_follow_the_contract`) and `tests/off.test.tsx::a_product_is_found_by_its_barcode` (asserts food-search-api 4fa861d in the lock).

Impact and regression: contract markdown, lock and two test files only. Full vitest suite, `npx tsc --noEmit` and `npx next build` must pass. OFF-R07, R08 and R09 are covered by the existing tests of T07 and T09 in `tests/off.test.tsx`.

## Phase contracts

Copy `contracts/nutrition-api.md` and `contracts/food-search-api.md` from fitos-docs at the agreement revisions and update `contracts.lock`, using the helper's sync (never by hand). Then repin: both assertions in `tests/nutrition-api.test.ts` to 4fa861d6146c2bf0a74ab11de914810007ccd8c4, and the assertion in `a_product_is_found_by_its_barcode` to 99667fe7d3fbfd96edda34ead32a620b61773b9a. Independent of any other phase.

Task parts, all by existing automated tests, no test added:
- OFF-039: `ajustes_shows_the_attribution` (the attribution in Ajustes) and `a_product_is_found_by_its_barcode` (the food-search-api contract point, now pinned at 99667fe).
- OFF-031: `a_copy_cannot_be_a_recipe_ingredient` (nutrition-api contract point, now pinned at 4fa861d).
- OFF-037: `the_search_screens_work_at_every_width_and_theme`, the automated stylesheet audit of the search screens; the manual width/zoom check belongs to delivery.
