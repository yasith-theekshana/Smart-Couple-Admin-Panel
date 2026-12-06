# Administration expansion deployment

The canonical migration is `20261203000000_administration_modules.sql` in the Flutter repository. It depends on the foundation tables and helpers from version 20261129000000 and editorial authorization from 20261129000800. Production migration history was read from project `rcloiccaojcbohrfcjxx`. The article contract exists, and the administration authorization function and legal table were absent at inspection. This migration does not modify existing articles, users, workspace rows or registration behavior.

## Data and access

- A private singleton binds the confirmed, existing editorial account to its Auth UUID. An existing article editor without this binding cannot use the new administration functions. Revoking the editorial grant also revokes operations access.
- Scoped user metadata returns email, verification, registration, last sign-in, current Auth ban evidence, and the existing preferred language. Workspace history returns creation dates only. Dates and dashboard registration buckets use UTC. An active workspace means unarchived. The API reports null if the archival field is absent.
- Dashboard counts are computed in PostgreSQL. Published announcements include scheduled and expired published rows. The expired metric counts published rows with a past expiry. The registration chart counts calendar days for 7 or 30 days and calendar months for the current year.
- Announcement RLS gives a confirmed mobile reader only scheduled currently published content. The server determines start and expiry. Mobile dismissal is per user on the Android device.
- Saved APK release settings are public configuration. Verify that the download is reachable over HTTPS and serves the correct APK. Sign the release with the same signing key and package ID `com.smartcouple.app` as the installed build. Upload and test that APK before requiring updates. Android checks the installed build, verifies availability before blocking, and handles network failure by leaving the app usable.
- Legal drafts and historical versions are admin-only. Public routes `/legal/privacy` and `/legal/terms` show the latest applicable published version and are usable before login. Published revisions are immutable through the application role. Draft templates require owner review and contact details before publication. This migration leaves consent tracking to the separate workflow.

## Apply only after approval

1. Compare the live migration list against the canonical repository. Use a disposable deployment folder with exactly the remotely recorded migrations and `20261203000000_administration_modules.sql`.
2. Confirm the sole verified approved editor has a row in `public.admin_users`. Use the target project `rcloiccaojcbohrfcjxx`. Before any write, run `supabase db push --remote=rcloiccaojcbohrfcjxx --include-all --skip-vault --dry-run`. Require exactly one migration, zero roles and zero seeds. The pending workspace-departure, workspace-photo and registration-agreement migrations are separate work.
3. Run `supabase/verification/administration_modules.sql` only on a disposable database. Run the admin test suite and the Flutter build. After approval, use the same isolated folder and flags without `--dry-run` to apply.
4. Confirm the migration record, single operations assignment, function grants, row-level policies and current legal views. With the approved admin session, open the new pages. Verify the public legal routes show an empty state until a reviewed revision is explicitly published.
5. Publish the web build only with separate approval and existing Vercel environment variables. The Flutter APK update and legal features handle missing backend configuration. Keep any concurrently developed consent enforcement out of this release unless separately approved and verified.

For recovery, redeploy the previous frontend or withdraw the APK. Clear `update_required` through the approved operations account if a required update cannot be installed. Disable operators by removing the singleton grant through an owner-approved SQL session. Use a forward migration for schema defects and keep published legal history.
