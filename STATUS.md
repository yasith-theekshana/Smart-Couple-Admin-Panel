# SmartCouple Admin Panel development history

## 2026-12-02 02:06 SLST · Phase 01 inspection and Phase 02 start
- Objective and Git — verify the editorial contract and initialize the independent app on main. No admin commits yet. Mobile HEAD 4b6de7e and recovery checkpoint 080f4ad.
- Files — STATUS.md, package.json, .gitignore and .env.example created. Mobile files inspected read-only.
- Features — confirmed verified-email RPC authorization, optimistic writes, French fallback, free-text categories, and server timestamps. Reuse the backed-up write and preview patterns in a new feature-based implementation.
- Backend and migration — mobile status records 0800 as pending after production shopping migration. Live catalog unverified.
- Verification and results — Git checkpoint and mobile source located. Windows tooling discovery found no Docker, Supabase CLI or psql on PATH. WSL enumeration denied in sandbox.
- Issues and remaining work — dependency installation, application implementation and independent backend verification pending. No deployment. Next, configure build and implement the application.

## 2026-12-02 02:35:56 +05:30 · Phases 02–12 implementation and Phases 13–17 verification start
- Objective and Git — build and verify the independent editorial app. Branch main, first checkpoint pending. Latest inspected mobile HEAD 016716d.
- Files — added build and lint configuration, src/app.tsx, feature modules, English and French dictionary, styles, copied logo and licensed fonts, Vercel setup, browser and unit tests, lifecycle and catalog scripts, and project documentation.
- Features implemented — session restoration, login, recovery, editorial gate, dashboard, article filters, bilingual editing and preview, publishing, unpublishing, optimistic writes, confirmation and settings.
- Backend and migration — code uses the canonical public Data API and verified-email RPC. Production 0800 remains reported pending. Local port 54321 has no listener and WSL does not expose the required CLI or Docker binaries.
- Verification — npm install passed, audit reported zero vulnerabilities, lint passed, and Vitest passed 7/7. Initial typecheck and build caught a browser fixture typing error. First Playwright launch required a different Chromium revision than the cached browser. Both fixes are being verified.
- Remaining work — rerun frontend checks, probe production read-only, test the canonical SQL where runtime permits, and commit. No deployment or role assignment. Next, finish verification and record its boundaries.

## 2026-12-02 02:48:56 +05:30 · Phases 13–17 verification and delivery checkpoint
- Objective and Git — verify the application, verify the canonical editorial migration in isolation, and prepare the first local commit on main.
- Files — added TEST_RESULTS.md, AGENTS.md and the supplemental isolation SQL. Updated frontend lazy loading, Vercel headers, safe diagnostics, and browser fixture coverage.
- Features — implemented and verified locally against HTTP fixtures: auth and recovery routing, authorization and revocation, responsive navigation, dashboard and editor workflows, draft and publication transitions, delete confirmation, and French/English rendering.
- Backend and migration — production read-only probes returned HTTP 404 PGRST205 for both tables and PGRST202 for the administrator RPC. Mobile history marks 20261129000800 pending. The canonical migration and two disposable PostgreSQL assertion suites passed with fixture Auth plumbing.
- Verification — npm install, npm run lint, npm run typecheck, npm run test (7/7), npm run test:e2e (5/5), npm run build, and node --check scripts/verify-article-lifecycle.mjs passed. The executable override used preinstalled Chromium. Build warnings are documented.
- Boundaries — live catalog, real disposable Supabase REST and Auth recovery delivery, Android rendering and hosting remain unverified. The mobile reader flag defaults off. Frontend deployment, production migrations and administrator assignment await approval. No production changes.
- Next — checkpoint the local repository, then provision a disposable Supabase runtime and verify the reader lifecycle with approved test identities.

## 2026-12-02 09:52:36 +05:30 · Local checkpoint and development close
- Objective and Git — preserve the independent application and verification record on main. Application checkpoint f508550.
- Files — modified STATUS.md only in this closing entry. Copied font licenses had trailing whitespace normalized before the application checkpoint. Earlier status entries are preserved.
- Features — editorial workspace, authentication and recovery, localized content tools, secured preview and production build are implemented. The first checkpoint contains all project documentation and test sources.
- Backend and migration — application uses the existing project public configuration from ignored .env.local. Production 0800 is pending according to mobile records and missing-object API responses.
- Verification — staged whitespace check passed after normalizing the licenses. Prior verification entry and TEST_RESULTS.md record the passing frontend and SQL results and the live checks still pending.
- Known issues and remaining work — phase history was recorded in grouped entries. Real disposable Supabase Auth/REST, Android reader verification and authorized live catalog checks remain pending.
- Deployment and next step — local checkpoint only. Start a disposable Supabase stack and run the documented lifecycle checks before requesting article-only production deployment and administrator assignment.

## 2026-12-02 18:13:20 +05:30 · Live integration inspection
- Admin main was clean at 6a170a6. Recovery branch checkpoint/pre-live-supabase-20261202 created. Mobile new/uii has unrelated work in progress.
- Reviewed canonical migration and status. Owner approved only migration 20261129000800 and single-editor access. No database or Auth operation performed during inspection.

## 2026-12-02 18:27:16 +05:30 · Production migration and Auth account
- Live Auth settings returned HTTP 200. Live catalog confirmed both foundation dependencies and absence of editorial objects before deployment. Canonical and supplemental disposable PostgreSQL tests passed.
- Supabase CLI applied only 20261129000800_relationship_articles.sql after an exact dry run. Vault changes skipped. Managed backup list was empty and local schema dump required Docker, which was unavailable. Recorded a scoped catalog snapshot before the additive migration. No existing editorial tables or rows existed then.
- Auth lookup returned zero matching users. Created the approved account through the Auth Admin API and confirmed it using the individual administrator setting. Shared Auth settings were preserved. Mobile STATUS.md received a deployment entry.

## 2026-12-02 18:28:21 +05:30 · Live editorial authorization
- Production catalog confirmed migration 20261129000800, RLS on both tables, all four editorial policies, both timestamp triggers, and the expected grants. Before assignment there were no editorial grants. Afterwards exactly one grant matched the approved verified Auth UUID and password presence was confirmed.
- Starting live browser and reader checks with one temporary fixture article.


## 2026-12-02 18:34:07 +05:30 · Live verification complete
- Live browser passed Supabase Auth, protected dashboard, title and category filters, bilingual draft, preview and fallback, publishing, editing, unpublishing, deletion and the restored dashboard total.
- Production PostgreSQL reader role excluded drafts and unpublished articles, returned the published article and subsequent edit, and returned false for editorial authorization. Anonymous protected route and article REST denial passed. Zero temporary test fixtures remained and exactly one editor grant remained.
- Final local checks passed lint, typecheck, Vitest 7/7, production build, intercepted Chromium 5/5, and both disposable SQL suites.
- Files updated: STATUS.md, TEST_RESULTS.md, DEPLOYMENT_GUIDE.md and LIVE_SUPABASE_RUNBOOK.md. Mobile STATUS.md was appended when the migration was deployed. No application or mobile UI change. Local Vite returned HTTP 200. Website remains local.
- Remaining: Android reader rendering with ENABLE_RELATIONSHIP_ARTICLES=true, live password-recovery email and password rotation before any public website release. Recovery checkpoint on admin main: checkpoint/pre-live-supabase-20261202 at 6a170a6.

## 2026-12-02 19:13:17 +05:30 · Article language selection
- Started on live-supabase-integration at d3e8c13. Added French, English and Both support in the editor and coordinated the local canonical Supabase migration with Flutter reader fallback. Production rollout is pending approval.

## 2026-12-02 19:16:36 +05:30 · Article language selection verified locally
- The editor offers French, English and Both, validates the chosen fields, and preserves legacy partial translations. Admin preview and Flutter reader fall back to the available language.
- Verification passed: lint, strict typecheck, 8 Vitest tests, 6 intercepted Chromium tests, Vite build, targeted Dart analysis, canonical and supplemental SQL suites, and disposable checks for English-only and legacy records.
- Production still requires the canonical migration 20261202000300 and the updated mobile reader before English-only articles are published. No production change or GitHub push in this phase.

## 2026-12-02 19:23:25 +05:30 · Production article language migration
- Applied only canonical migration 20261202000300_article_language_selection.sql to rcloiccaojcbohrfcjxx after an exact isolated dry run. The live article table had zero rows at preflight. No unrelated migrations, roles, seeds or vault changes were applied.
- Production verification passed: recorded migration, validated language constraint, and English-only draft insert under the editorial authenticated role. Verification draft was rolled back. Updated Flutter reader release remains pending.

## 2026-12-02 19:28:08 +05:30 · Cover image troubleshooting
- Confirmed the saved cover points to a Google share page that returns HTML after redirects. Added a public direct-image URL hint and visible failed-load feedback in the preview.
- Lint, typecheck, 8 unit tests and build passed locally. Replacing the production cover requires the intended image file URL.

## 2026-12-02 19:36:08 +05:30 · Article cover upload implementation
- Replaced the link input with a file picker and local preview. Added the canonical article-covers Storage migration for public image reads and editorial-only uploads. Production approval is pending.

## 2026-12-02 19:41:15 +05:30 · Article cover upload verified locally
- Passed lint, strict typecheck, 8 unit tests, production build and all 6 simulated Chromium tests. Chromium covered file preview, uploaded URL persistence and reuse after a failed article save. Disposable PostgreSQL checked bucket settings and denial for unauthenticated and noneditor uploads.
- Migration 20261202000400 remains local pending approval. Existing cover URLs are retained and cover objects are publicly readable by URL.

## 2026-12-02 19:43:54 +05:30 · Production article cover storage
- Applied only 20261202000400_article_cover_storage.sql to rcloiccaojcbohrfcjxx after an isolated dry run. The article-covers bucket was absent at preflight. No unrelated migrations, role, seed, or vault changes were applied.
- Live verification passed: the authenticated editorial user uploaded a test PNG, its public URL returned the expected bytes and image type, and the temporary object was removed through Storage. No article records were changed.

## 2026-12-03 00:31:22 +05:30 · Administration expansion inspection and architecture
- Recovery branches preserve admin 7901bd1 and Flutter b74bd4a. Mobile had pre-existing changes in three audit/status documents. Production migration history verified read-only. Workspace departure 20261129000900 is pending, so the active workspace count must report unavailable.
- Starting implementation of scoped operations authorization, metadata RPCs, and content publishing. Production deployment remains pending approval.

## 2026-12-03 09:58:55 +05:30 · Production administration expansion schema
- The owner explicitly approved only 20261203000000_administration_modules.sql. Disposable SQL verification and a fresh isolated production dry run passed. Applied that one migration to rcloiccaojcbohrfcjxx. No legal content, announcements, or APK settings were seeded. Separate registration-agreement, workspace-departure, and workspace-photo migrations were excluded.

## 2026-12-04 00:09:26 +05:30 - Git push started
- Owner requested a push of live-supabase-integration. Preflight found uncommitted changes and an upstream with no locally recorded divergence.

## 2026-12-04 00:09:27 +05:30 - Git push result
- Git push succeeded for the committed branch. Working tree changes were excluded.

## 2026-12-06 · Public app page started
- Inspecting the existing browser routes and APK settings for a public app page.

## 2026-12-06 · Public app page implementation checkpoint
- Added the bilingual homepage at /, the APK link sourced from Application Settings, and the protected /admin entry. The existing public release read policy supports the page. No local APK was found in the admin or canonical Flutter source file listing.

## 2026-12-06 · Public app page verified locally
- Lint, strict typecheck, 10 unit tests, 10 Chromium tests and production build passed. Used cached Chromium because the default Playwright revision was unavailable.
- Browser fixtures confirmed the configured APK link and version, unavailable state when no release is configured, and admin sign-in enforcement. A real hosted APK was not exercised. Public deployment remains pending owner approval.

## 2026-12-06 · Full public website started
- Expanding the app homepage into a responsive public product website with navigation, installation guidance and FAQ.

## 2026-12-06 · Public website implementation checkpoint
- Added responsive public navigation, hero artwork from the existing mobile assets, feature descriptions, APK installation and FAQ sections, and footer links to legal pages and admin.

## 2026-12-06 · Full public website verified locally
- Production build and all 10 Chromium tests passed. Verified mobile navigation, FAQ expansion, layout width, configured APK link and protected admin entry. Started the local preview on port 5173. Public deployment remains pending owner approval.

## 2026-12-06 · Git checkpoint and remote verification
- Verified that live-supabase-integration tracks origin/live-supabase-integration on the existing Smart-Couple-Admin-Panel GitHub repository. Preparing the public website and its administration dependencies for a local commit.
- Verified the commit scope includes the public website, the administration modules it uses, tests, and the project history. Prior checks passed lint, production build and 10 browser tests.

## 2026-12-10 · Android APK build started
- Checking the Flutter release configuration for a local APK build.

## 2026-12-10 · Android signing checkpoint
- The Flutter checkout has no android/key.properties. Started a debug APK build in an isolated copy using the existing local Dart defines. The source checkout is read-only for this task.

## 2026-12-10 - Admin URL update started
- Reviewing route definitions, links, and authentication redirects for the /admin prefix.

## 2026-12-10 · Android debug APK built and verified
- Fresh debug APK built from the isolated copy and saved as SmartCouple-1.0.0-build1-debug-2026-12-10.apk. Android build tools verified its signature and package metadata. Owner signing configuration is required for a distributable release APK.

## 2026-12-10 - Admin URL update verified locally
- Moved admin navigation, sign-in and recovery to /admin, with redirects for older admin URLs. Public home and legal URLs retain their existing paths.
- Lint, typecheck, 10 unit tests, production build and 10 fixture-backed Chromium tests passed. The local login URL returned HTTP 200 on port 5173.
- Public deployment and Supabase Auth configuration were untouched. The deployment guide records the new recovery callback allow-list entry.

## 2026-12-10 · Android launcher icon update started
- The existing APK uses the Flutter logo. Rebuilding the debug APK with the existing SmartCouple artwork in the isolated Flutter build copy.

## 2026-12-10 · SmartCouple launcher APK verified
- Rebuilt the debug APK using the SmartCouple logo at all five Android icon densities. Verified the APK signature, manifest icon references and packaged launcher image. Icon changes were applied only to the isolated build copy.

## 2026-12-10 · Android Back navigation started
- Flat Flutter routes reached by replacement can exit on Android Back. Implementing in-app fallback destinations in the isolated build copy and verifying actual Back dispatch with Flutter tests.

## 2026-12-10 - Admin email-code recovery started
- Adding code entry to the admin password reset flow and preserving existing recovery links.

## 2026-12-10 - Admin email-code recovery checkpoint
- Added code request and verification in the admin panel. The shared Supabase recovery email requires the Token template variable to deliver the code.

## 2026-12-10 · Android Back APK verified locally
- Debug APK rebuilt with the SmartCouple icon and Back navigation fix. APK signature verification and all 103 Flutter tests passed, including system Back dispatch on standalone routes, pushed screens, and tabs. Verified the source patch applies to the read-only Flutter checkout. Physical Android testing remains pending.

## 2026-12-10 - Admin email-code recovery verified locally
- Sign-in and settings open the same password reset form. The form verifies the Supabase recovery code before opening the new-password screen. Existing link callbacks remain supported.
- Lint, typecheck, 10 unit tests, production build and 11 fixture-backed Chromium tests passed. Browser coverage exercised invalid and valid codes and the existing PKCE callback.
- Shared production Auth configuration was left untouched. The deployment guide documents the template variable required for code delivery, which was not verified live.

## 2026-12-10 · Workspace photo upload diagnosis started
- Comparing the APK image picker and upload flow with the deployed private photo function and verification history.

## 2026-12-10 · Workspace photo diagnosis checkpoint
- Confirmed the APK uses the current photo picker and private upload client. Hosted photo migrations and authenticated API tests are recorded in the mobile history. A current unauthenticated read reached the project gateway and returned HTTP 401. The client displays a generic message for distinct Edge Function errors, so the specific phone failure is unconfirmed without its symptom or an authenticated disposable reproduction. No production writes performed.

## 2026-12-10 - GitHub branch publication verified
- Published the existing main baseline at d3e8c13 and feature/admin-password-recovery at 17adcab. Verified both remote refs and configured local upstream tracking. The feature branch contains the public website checkpoint and admin URL and recovery changes. APKs and the Android patch remain local.

## 2026-12-10 · Workspace photo audit and correction started
- Auditing Android selection, Functions request/response handling and hosted storage behavior after the reported failure.

## 2026-12-10 · Workspace photo resume fix verified
- Regression test reproduced workspace form disposal during resume-triggered refresh. The isolated fix keeps the loaded member form mounted and refreshes the displayed photo after save. All 11 widget tests passed, the debug APK signature verified, and installation on Pixel 7 succeeded. The source patch passed apply-check. No authenticated upload or production write was performed in this audit.

## 2026-12-10 · Personal photo upload removal started
- Removing the personal profile photo picker from the isolated Android build while retaining display and deletion of existing photos and shared workspace photo editing.

## 2026-12-10 · Personal photo upload removal verified
- Removed the personal profile upload button and picker code. Preserved display, retry and removal for existing photos. The workspace uploader remains available. Targeted analysis, 11 widget tests, APK signature verification, emulator installation and source patch apply-check passed.

## 2026-12-10 - Hosted admin CSP diagnosis started
- Tracing the reported browser warning to Zod's runtime code-generation probe under the Vercel Content Security Policy.

## 2026-12-10 - Hosted admin CSP diagnosis and local fix verified
- The public /admin returned HTTP 200 and showed the sign-in page at /admin/login. Zod's runtime code-generation probe explains the console warning. Disabled the probe for admin validation without modifying the Vercel security policy.
- Production build, lint and all 10 unit tests passed. Chromium served the production build with the Vercel headers, rendered admin sign-in, validated an invalid email, and reported zero CSP violations. The fix remains local pending push and deployment approval.

## 2026-12-10 · Account legal documents diagnosis started
- Checking the effective public legal documents and the Account legal reader before rebuilding the Android APK.

## 2026-12-10 · Account legal APK verified
- Live read-only RPC checks returned HTTP 200 and null for both privacy and terms, confirming there are no effective published versions. The Account reader now distinguishes unpublished documents from retryable loading failures. Widget fixtures verified both published documents display and the unpublished state is explicit. All 12 targeted widget tests, APK signature verification, Pixel 7 installation and source patch apply-check passed. Live document text remains dependent on owner-approved publication.

## 2026-12-11 - Workspace notifications
- Added a notification feed to Workspace Management for workspace owners leaving, partners leaving, and workspace deletions. The shared Supabase migration records events and provides an operations-admin-only paginated RPC. The feed shows event type and time without exposing account identifiers or workspace names.
- Verification passed: Admin Panel lint and typecheck, plus disposable PostgreSQL checks for event recording, pagination, and denial of access to regular accounts. Hosted deployment is pending.

## 2026-12-11 - Admin editor and navigation fixes started
- Reviewing Application Settings navigation, article category selection, and shared rich-text controls.

## 2026-12-11 - Admin editor implementation checkpoint
- Removed the Application Settings navigation and route, replaced article category suggestions with a styled select and custom entry, and corrected formatting and cursor handling in the article editor.
- Added browser coverage for category persistence, hidden navigation, and Markdown output.

## 2026-12-11 - Admin editor and navigation fixes verified locally
- Passed lint, typecheck, 10 unit tests, production build, and 11 fixture-backed Chromium tests. Browser checks verified all six formatting buttons, category save and reopen, and removal of the Application Settings tab.
- Custom categories are stored with their articles and appear in the picker from saved articles. Hosted deployment is pending.

## 2026-12-11 - Quote and sidebar fixes started
- Inspecting Markdown quote boundaries and sidebar overflow.

## 2026-12-11 - Quote and sidebar implementation checkpoint
- Isolated quoted lines from nearby paragraphs, added quote removal on repeated activation, and hid the sidebar scrollbar while retaining scrolling.
- Added browser checks for quote boundaries and navigation in a short viewport.

## 2026-12-11 - Quote and sidebar fixes verified locally
- Lint, production build with type checking, and all 11 fixture-backed Chromium tests passed. Verified multiple quoted lines stay separate from surrounding paragraphs, quote formatting can be removed, typing into an empty quote works, and a short sidebar scrolls with its scrollbar hidden.
- Hosted deployment is pending.

## 2026-12-11 - Mobile article quote diagnosis started
- Comparing the reported reading screen with the Flutter article renderer and the admin editor's saved Markdown.

## 2026-12-11 - Mobile quote style checkpoint
- Confirmed the screenshot's italic body text matches the Flutter blockquote styling. Added a gold leading rule and shaded quote background in an isolated Flutter copy. The source patch passes apply-check.

## 2026-12-11 - Mobile quote APK disk-space blocker
- The widget regression passed before the APK build. Gradle packaging and the repeat widget run then hit an out-of-space error on C:. Checking available workspace storage for a clean retry.

## 2026-12-11 - Mobile quote styling verified
- The retry on the workspace drive passed all three targeted Flutter tests and completed the Android debug APK. Targeted Dart analysis reported no issues, the patch passes apply-check against the canonical checkout, and APK signature and copy verification passed.
- The debug APK and Flutter patch are in the admin workspace. Physical device testing and release deployment remain pending.

## 2026-12-11 - Inline quotation marks started
- Owner clarified that the article toolbar should insert literal double quotation marks around selected text.

## 2026-12-11 - Inline quotation marks checkpoint
- Changed the Quote button to insert plain double quotation marks and updated the browser regression to check the editor, live preview, and saved article.

## 2026-12-11 - Inline quotation marks verified locally
- Lint, production build with type checking, and all 11 fixture-backed Chromium tests passed. Verified literal double quotes in the editor, live preview, and saved article. Hosted deployment is pending.

## 2026-12-11 - Quote follow-up started
- Checking local and hosted editor versions after the reported failure.

## 2026-12-11 - Quote follow-up verified locally
- Re-ran the focused Chromium test and confirmed literal double quotes survive saving and reopening. Started the local editor on port 5173. Hosted URL and deployment approval are pending.

## 2026-12-11 - Legal policy deletion started
- Checking legal draft deletion and publication permissions.

## 2026-12-11 - Legal policy draft deletion checkpoint
- Added confirmed deletion for unpublished legal drafts and prepared a draft-only operations RLS migration patch. The patch passes apply-check against the read-only Flutter checkout.

## 2026-12-11 - Legal policy draft deletion verified locally
- Lint, production build with type checking, and all 11 fixture-backed browser tests passed. Confirmed cancellation, deletion of a legal draft, and continued public access to the published version.
- The backend migration passed source apply-check. Production migration and deployment are pending.

## 2026-12-11 - Published legal policy deletion started
- The reported rows are all published. Extending confirmed deletion to published versions and updating the migration patch.

## 2026-12-11 - Legal removal migration warning follow-up
- Traced the generic migration notice on policy removal to the new removal RPC dependency and added a specific message.

- Type checking, focused browser coverage of draft and published removal, and Flutter source patch apply-check passed. Production migration awaits explicit owner approval.

## 2026-12-11 - Production legal removal migration started
- Owner approved migration 20261211000400. Checking live access and migration prerequisites.

## 2026-12-11 - Production legal removal migration applied
- Applied only 20261211000400 after an exact dry run. Verified history and RPC grants. All three existing versions remain and the withdrawal table is empty.

## 2026-12-12 - Git push and submission refresh started
- Owner requested a Git push and updated source submission ZIP.

## 2026-12-12 - Git push and submission refresh completed
- Verified 853785e on origin/feature/admin-password-recovery. Rebuilt the admin and website ZIP with 59 files and the legal removal SQL. Verified extraction, credential exclusions, and preservation of the mobile ZIP.

## 2026-12-12 · Android run started
- Starting Pixel 7 with the latest local debug APK.

## 2026-12-12 · Android run verified
- Installed the latest local debug APK and confirmed SmartCouple was in the foreground on Pixel 7.

- Android System UI briefly blocked the window. Restarted the emulator's System UI and verified SmartCouple owns the focused window.

## 2026-12-12 - Hosted legal editor diagnosis started
- Tracing the article error shown in Privacy & Legal.

## 2026-12-12 - Legal editor checkpoint
- Added duplicate version handling and a browser regression for correcting a rejected revision. Hosted error code remains unconfirmed.

## 2026-12-12 - Legal editor verified locally
- Build, lint, 10 unit tests and the focused Chromium test passed. A simulated 23505 response retained the revision and a different version saved successfully. No production changes or push.

## 2026-12-13 - Legal editor push started
- Publishing the verified editor changes on feature/admin-password-recovery. Untracked files excluded.

## 2026-12-13 - Legal editor push verified
- Confirmed c47d2a798a57f9c8392ae2206538b488a9c4f0c7 on origin/feature/admin-password-recovery.

## 2026-12-13 - Admin ZIP started
- Packaging c47d2a7 and the legal removal migration.

## 2026-12-13 - Admin ZIP verified
- Created SmartCouple_Admin_Website_c47d2a7.zip from Git with SQL extracted from the tracked migration patch. Archive integrity, editor fix and local environment exclusions checked.

## 2026-12-13 - Website download check started
- Checking the supplied R2 address and local APK names.

## 2026-12-13 - Website download verified locally
- R2 root returned 404. Build 6 Debug returned HTTP 200 with the local APK size. Linked all three download controls directly to this file instead of querying release settings. Build and two homepage tests passed. No deployment.

## 2026-12-13 - Android installation instructions started
- Adding bilingual steps to the website download section.

## 2026-12-13 - Installation guide verified locally
- Added a guide link and four localized steps. Lint, build and both homepage tests passed. No deployment.

## 2026-12-13 - Download URL replacement started
- Switching all website download controls to the owner-supplied R2 root.

## 2026-12-13 - Download link replacement verified locally
- All three links target the exact R2 root. Removed Build 6 label. Both homepage browser tests passed. Root returned HTTP 404. No deployment.

## 2026-12-13 - New R2 APK check
- Root still returns 404. SmartCouple_Mobile_App_1.0.0.apk returns 200 with matching local size. Updating direct download links.

## 2026-12-13 - New direct link verified
- Both homepage tests passed with all three links targeting the new APK. No deployment.

## 2026-12-13 - APK version label started
- Adding Version 1.0.0 beside the download.

## 2026-12-13 - APK version label verified
- Desktop and mobile homepage tests passed with Version 1.0.0 visible. No deployment.

## 2026-12-13 - Version alignment started
- Centering the version beneath the APK button.

## 2026-12-13 - Version alignment verified
- Both homepage tests passed. Button and label centers matched within one pixel on desktop and mobile, including French on mobile.

## 2026-12-13 - Website push started
- Publishing the APK download, installation instructions and centered version with browser tests.

## 2026-12-13 - Website push verified
- Confirmed 7634f4db71a7a7916e7d48fe6df9faba027c438a on origin/feature/admin-password-recovery.

## 2026-12-13 - Submission verification checkpoint and push started
- Verified the restored admin ZIP checksum, documented dependencies and run instructions. Extracted tests passed with eight unit and nine browser cases. Development and preview sign-in pages loaded. Publishing the status update only.
