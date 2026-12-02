# Test results

Verified 2 December 2026 (Asia/Colombo) on Windows with Node 24.19.0 and npm 11.17.0.

| Check | Result |
| --- | --- |
| `npm install` | Passed. Lockfile created. npm audit reported zero vulnerabilities during installation. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed with TypeScript strict mode. |
| `npm run test` | Passed, 7 tests in 2 files. Covers French requirements, optional English and fallback, category constraints, cover URLs, search and filtering, validation, public-key configuration and safe Markdown. |
| `npm run test:e2e` | Passed, 5 Chromium tests with intercepted Supabase HTTP. Covers direct-route access, invalid credentials in both languages, session restoration and sign-out, ordinary-user denial, mobile sidebar keyboard navigation, revocation, the editorial lifecycle, unsaved changes, failed save and PKCE recovery. Used the locally installed Chromium executable via PLAYWRIGHT_EXECUTABLE_PATH. |
| `npm run build` | Passed. Generated dist with separate editor and Supabase bundles. The main JS bundle is 508.70 kB minified, 161.05 kB gzip. Rollup warned about the default 500 kB chunk threshold and two dependency comments in Zod. |
| `node --check scripts/verify-article-lifecycle.mjs` | Passed syntax validation. The live disposable REST scenario was blocked. |
| Canonical PostgreSQL SQL assertions | Passed in an ephemeral PGlite PostgreSQL runtime with synthetic Supabase Auth roles and fixture claims. Applied unchanged mobile foundation migration 20261129000000, article migration 20261129000800 and the canonical relationship_articles.sql verification suite. |
| Supplemental PostgreSQL assertions | Passed with scripts/verify-editorial-isolation.sql. Covers anonymous grants, editorial revocation, server-owned timestamp permissions and isolation from an unrelated synthetic household in the foundation tables. |

The first typecheck exposed an optional test fixture row and the first Chromium launch expected a browser revision absent from the cache. After fixing the fixture typing, using the installed Chromium binary and matching the Auth error envelope in the fixture, the final checks passed.

## Production and mobile verification

The configured public key was used for read-only requests on project rcloiccaojcbohrfcjxx. The article and administrator table requests used limit=0. The RPC request used GET. No production article or identity was modified.

| Production endpoint | Result |
| --- | --- |
| relationship_articles | HTTP 404 PGRST205 |
| admin_users | HTTP 404 PGRST205 |
| is_article_admin | HTTP 404 PGRST202 |

The results match the mobile history, which records 20261129000800 as pending. An authorized production PostgreSQL catalog session was unavailable. Policies, triggers and grants were therefore verified in disposable PostgreSQL only. The checked-in catalog query supports verification after owner access is available.

No disposable Supabase server was listening locally, and Supabase CLI, Docker and psql were unavailable on the Windows and WSL paths checked. The browser tests exercised SDK behavior against HTTP fixtures, and the PostgreSQL suites exercised the SQL independently. Real Supabase Auth and email delivery, the end-to-end REST reader lifecycle, Android rendering and Vercel deployment remain unverified. The mobile article reader flag defaults to off.


## Live production integration, 2 December 2026

- Supabase CLI recorded only migration 20261129000800 on project rcloiccaojcbohrfcjxx. Verified RLS on both new tables, four article policies, two timestamp triggers and the expected execution and write grants. The only editorial grant matches the confirmed Auth account created for the owner. Prior editorial grant count was zero.
- Live Chromium on the existing local app verified sign-in, dashboard, article listing, title search, category filter, French and English draft, preview, French fallback, publication, editing while published, unpublication, deletion and dashboard totals after cleanup. The final database check found zero temporary article fixtures.
- PostgreSQL session-role checks, using a verified noneditor claim, verified production reader exclusion for drafts and unpublished articles, the published query, visibility of edits and editorial RPC rejection. Anonymous protected web access and published-article Data API denial passed. The browser mobile-user denial and unauthorized-write regression checks also passed in the simulated Chromium and disposable SQL suites respectively.
- Final local run passed lint, strict typecheck, Vitest 7/7, the build, Chromium 5/5 with intercepted endpoints, the canonical disposable PostgreSQL SQL suite and the supplemental isolation SQL suite. The build retains the documented Rollup warnings.
- Android rendering and live password-recovery email delivery were outside the verified paths. The mobile article flag remains off by default.

## Article language selection

Passed local lint, strict typecheck, 8 Vitest tests, 6 Chromium tests with intercepted requests, the production build, and targeted Dart analysis. Disposable PostgreSQL accepted English-only rows, rejected incomplete rows, and retained existing partial translations. Both SQL security suites passed after the new migration. Production records migration 20261202000300 and its validated constraint. An English-only draft inserted under the authenticated editorial role passed and was rolled back. The Flutter reader release remains pending.

## Production cover uploads

Production migration 20261202000400 created the article-covers bucket and editorial upload policy. The live editor account successfully uploaded a PNG through the Storage API. The public URL returned HTTP 200, image/png and the expected bytes. The fixture was removed and existing articles were preserved.
