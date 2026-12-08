# T12 fitos-web: accredit identity, settings, progress and Hoy

## Audit

Proposal review `a90b3180d4862fae321f490feac1909e8c165e32` fixes T12 to the 19-case union of T02, T03 and T08 in fitos-web and resolves finding `fitos-web-T12-F034d15c9975b4c059041e4d35f87320d`. The pinned integration base is `af08d8be34e5c2cb933a95153b16914249cf4c4c`; T08 is incorporated from task commit `52e7a1e77186d18004502d5e4ca266f4f9bff1be` (tested at `c2e95ac53c84ecb67461604f189d4341bf5b420d`). The 19 cases cover seven AUT, seven ACC, two HIS and three NAV contributions.

The existing web screens and tests are the subject of this adaptation. Auth, profile and progress contracts are pinned in the implementation request; their consumer behavior is already present at the base. The four contract points AUT-001, AUT-007, ACC-001, ACC-010 and HIS-005 retain separate producer and consumer links. T12 accredits only the fitos-web links. No application, contract, stored-data or test behavior change is planned. If a link is missing, extra or failing, record a T12 finding and use proposal review for shared scope changes.

## Decisions

1. Use the existing exact web JUnit identity for each assigned case, inherited from its T02, T03 or T08 verification part. Compare the five contract-point links with the frozen agreement and execute all 19 links through the declared web suite.
2. Group audit and evidence by identity, settings, weekly progress and Hoy. Settings review depends on identity because onboarding and security use auth state; progress review depends on settings because profile units and timezone affect presentation; Hoy review depends on progress because its session display shares the progress client. Identity has no phase dependency after assessing these source imports.
3. The web suite is the product manifest command `npm ci --no-audit --no-fund && npx vitest run --reporter=junit --outputFile=artifacts/web-tests.xml`. The repository Dockerfile remains the source for build and typecheck technical checks.

## Impact and regression

The expected implementation adds only the T12 plan and harness task records. The complete declared web suite provides regression evidence for all existing screens. Verify exact JUnit classname and name pairs; aggregate pass counts are insufficient. Build and typecheck are technical checks; user-visible validation belongs to delivery.

## Persisted data

Every phase declares `changes_data: false`. These phases read existing source and run existing tests; no migration, browser storage transformation or server-side persisted-data change is planned.

## Phase identity-accreditation

Accredit the implemented registration, verification, sign-in and password-recovery screens against their web JUnit links.

Source paths: `app/auth/api.ts`, `app/auth/RegisterForm.tsx`, `app/auth/VerifyEmail.tsx`, `app/auth/LoginForm.tsx`, `app/auth/ForgotPassword.tsx`, `app/auth/ResetPassword.tsx`, `tests/aut.test.ts`, `tests/register.test.tsx`, `tests/verify.test.tsx`, `tests/recovery.test.tsx`.

Run the listed test modules as part of the full web suite and compare their exact JUnit identities with the reviewed task links. No source edit is expected.

## Phase settings-accreditation

Accredit the implemented onboarding, profile, preferences, security and privacy screens against their web JUnit links.

Source paths: `app/account/api.ts`, `app/account/Onboarding.tsx`, `app/account/WeightField.tsx`, `app/account/ProfileForm.tsx`, `app/account/Preferences.tsx`, `app/account/Security.tsx`, `app/account/DataPrivacy.tsx`, `tests/acc.test.ts`, `tests/profile.test.tsx`, `tests/preferences.test.tsx`, `tests/privacy.test.tsx`.

Run the listed test modules as part of the full web suite and compare their exact JUnit identities with the reviewed task links. No source edit is expected.

## Phase progress-accreditation

Accredit weekly progress figures and the Progreso segment against their web JUnit links.

Source paths: `app/progress/api.ts`, `app/progress/WeekProgress.tsx`, `app/app/progreso/page.tsx`, `tests/his.test.ts`, `tests/progress-view.test.tsx`.

Run the listed test modules as part of the full web suite and compare their exact JUnit identities with the reviewed task links. No source edit is expected.

## Phase today-accreditation

Accredit the Hoy empty and completed-session states against their web JUnit links.

Source paths: `app/hoy/Hoy.tsx`, `app/app/hoy/page.tsx`, `tests/hoy.test.tsx`, `tests/nav.test.ts`.

Run the listed test modules as part of the full web suite and compare their exact JUnit identities with the reviewed task links. No source edit is expected.

## Verification parts

- **AUT-001** (contract): `tests/aut.test.ts.a_new_email_gets_the_check_your_email_response`.
- **AUT-003** (web): `tests/register.test.tsx.short_password_shows_server_error`.
- **AUT-005** (web): `tests/verify.test.tsx.expired_verification_offers_resend`.
- **AUT-007** (contract): `tests/aut.test.ts.a_verified_member_signs_in`.
- **AUT-013** (web): `tests/recovery.test.tsx.forgot_password_shows_generic_confirmation`.
- **AUT-014** (web): `tests/recovery.test.tsx.reset_password_accepts_valid_token`.
- **AUT-015** (web): `tests/recovery.test.tsx.used_reset_link_offers_recovery`.
- **ACC-001** (contract): `tests/acc.test.ts.saving_the_display_name_completes_onboarding`.
- **ACC-003** (web): `tests/acc.test.ts.a_missing_or_invalid_browser_zone_falls_back_to_madrid`.
- **ACC-007** (web): `tests/acc.test.ts.pounds_are_shown_and_kilograms_stored`.
- **ACC-008** (web): `tests/profile.test.tsx.timezone_change_asks_confirmation_before_saving`.
- **ACC-009** (web): `tests/preferences.test.tsx.dark_theme_choice_is_saved_and_applied`.
- **ACC-010** (contract): `tests/acc.test.ts.changing_the_password_revokes_the_other_sessions`.
- **ACC-013** (web): `tests/privacy.test.tsx.unavailable_entries_say_so`.
- **HIS-005** (contract): `tests/his.test.ts.the_weekly_figures_count_the_week_s_sessions`.
- **HIS-012** (web): `tests/progress-view.test.tsx.progreso_shows_the_weekly_entreno_segment`.
- **NAV-007** (web): `tests/hoy.test.tsx.hoy_shows_the_empty_state_before_any_session`.
- **NAV-008** (web): `tests/hoy.test.tsx.hoy_says_there_are_no_sessions_today`.
- **NAV-009** (web): `tests/nav.test.ts.hoy_lists_today_s_completed_sessions`.
