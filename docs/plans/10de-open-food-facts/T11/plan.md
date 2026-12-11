# T11 fitos-web: pin food-search-api after the basis and nameless product rules

Shared context. Addresses T03, T05, T07 and T10 (implemented, not reopened). The web copy of `food-search-api` (lock 99667fe) is older than the agreement revision 8700a03 (sha 201ebf85...), which records two backend rules decided in R03: basis ml only for a number followed by ml, cl or l, and a product with no name is not found. The web does not change behavior: it only vendors the contract. `nutrition-api` stays at 4fa861d (unchanged). No persisted data, no migration, no app code.

Audit: the only test pinning the food-search-api revision is `tests/off.test.tsx::a_product_is_found_by_its_barcode` (line 17, `contracts.lock` contains 99667fe7...). `tests/nutrition-api.test.ts` pins nutrition-api 4fa861d, which does not change, so it is untouched. Other tests reading `contracts.lock` pin other contracts.

Impact and regression: contract markdown, lock and one test file. Full vitest suite, `npx tsc --noEmit` and `npx next build` must pass. Regression: OFF-R03, R04, R05, R06, R07, R08, R09, R11, all covered by existing tests in `tests/off.test.tsx`.

## Phase contracts

Copy `contracts/food-search-api.md` from fitos-docs at 8700a035e728798d45ed4ab4748b0bfc76e6d2e4 and update `contracts.lock` through the helper's sync at implementation (triggered by the OFF-010, OFF-015 and OFF-039 contract points; never by hand). Then repin the assertion in `a_product_is_found_by_its_barcode` to 8700a035e728798d45ed4ab4748b0bfc76e6d2e4. Independent of any other phase.

Task parts, all by existing automated tests in `tests/off.test.tsx`, no test added; each case maps to the test named after its title (OFF-010 also carries the revision pin):
- OFF-032, OFF-033, OFF-034, OFF-035, OFF-036, OFF-037: add food screen, loading and results, detail, appended results, not-found manual food, widths and themes.
- OFF-010, OFF-012, OFF-013, OFF-014, OFF-045: lookup by barcode, not found, malformed, member copy, typed code cleaning.
- OFF-015, OFF-018, OFF-019, OFF-021: search order, query length, empty versus unavailable.
- OFF-022, OFF-023: data quality labels.
- OFF-024, OFF-025, OFF-026, OFF-029: local copy saving and logging.
- OFF-031, OFF-038, OFF-039: not an ingredient, attribution on OFF foods only, attribution in Ajustes.
Manual width/zoom checks belong to delivery.
