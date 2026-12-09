# Deployment guide

## Prepare the shared schema

See [the single-editor runbook](LIVE_SUPABASE_RUNBOOK.md) for the authorized production account, deployment checks, and browser verification.

The project owner should verify remote version history and run scripts/article-catalog.sql in an authorized SQL session for project rcloiccaojcbohrfcjxx. If version 20261129000800 is pending, obtain approval for that exact migration and take a recoverable backup. Use a clean disposable copy of the canonical mobile repository and the approved, already linked CLI configuration. Compare remote history and include only the already recorded migrations and the unchanged 20261129000800_relationship_articles.sql in the migration input. Keep all other pending migrations outside that deployment copy's migration input.

Run `supabase migration list --linked` and `supabase db push --linked --include-all --dry-run`. The dry run must show **only** 20261129000800_relationship_articles.sql. Stop on missing history, project mismatch, or any additional migration. After explicit approval, use the identical directory and flags with `supabase db push --linked --include-all`. Confirm the recorded version and run the read-only catalog check. Grant access separately to an explicitly approved confirmed Auth UUID through the SQL editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users
where id = 'APPROVED_AUTH_UUID'::uuid and email_confirmed_at is not null
on conflict (user_id) do nothing;
```

## Vercel

After approval, import the independent repository or deploy its build using Vercel's Vite preset, project root, npm ci, npm run build and output directory dist. Use a free plan only if the project is eligible. vercel.json provides SPA rewrites and baseline browser security headers. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the intended Vercel environments. Add the exact approved admin-origin /admin/reset-password URL to the existing Supabase Auth redirect allow-list. Preserve the mobile redirects and existing Auth Site URL. The PKCE link must open in the browser profile that requested it.

Before releasing, review the RLS rules and grants, verify the article lifecycle on disposable data, confirm the published reader policy and test recovery against the approved callback. Only enable the mobile reader flag in an approved release.

## Rollback

Redeploy the previous Vercel build or take the application offline. Remove the admin recovery redirect if withdrawing the site. Revoke an editor by removing only the approved UUID from public.admin_users in an authorized SQL session. For schema issues, use an approved corrective migration in the mobile repository. Database restore requires separate approval.

For email-code recovery, include the code in the shared Supabase Reset Password email template using `{{ .Token }}`. Keep the existing confirmation link for clients that use link-based recovery. Verify delivery with a disposable Auth account before rolling out the template.
