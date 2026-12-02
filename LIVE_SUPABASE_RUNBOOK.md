# Live Supabase setup for the single editorial administrator

Target project `rcloiccaojcbohrfcjxx`. The application uses its existing publishable key. Run privileged steps from the project owner's authenticated Supabase Dashboard and CLI session.

1. Open **Authentication → Users** in the target project and search for `couplesmart751@gmail.com`. For an existing user, record its UUID and confirm that the email has been verified. Use **Send password recovery** from the user details if available, or the application's **Forgot password?** flow after adding the exact local callback to the Auth redirect allow-list. For a new user, use **Add user → Send invitation** and have the mailbox owner accept and set a fresh password. Preserve the existing UUID and keep shared mobile signup and confirmation settings in place.
2. In the target project's SQL Editor, run [the read-only catalog check](scripts/article-catalog.sql). Verify that the foundation migration is recorded and that `smartcouple_private.is_verified()` and `smartcouple_private.touch_updated_at()` exist. Follow [the article-only deployment procedure](DEPLOYMENT_GUIDE.md#prepare-the-shared-schema) using a disposable copy of the canonical mobile migration directory. With Supabase CLI v3, use `--remote` in place of `--linked` and include `--skip-vault`. Continue only when the dry run lists exactly `20261129000800_relationship_articles.sql`. After applying it, rerun the catalog and record the deployed version in both status files.
3. In the SQL Editor, inspect existing editorial grants and record any affected editor before assigning the single role.

```sql
select a.user_id, u.email, a.granted_at
from public.admin_users a
join auth.users u on u.id = a.user_id;

select id, email, email_confirmed_at is not null as confirmed,
       coalesce(encrypted_password, '') <> '' as password_configured
from auth.users
where lower(email) = 'couplesmart751@gmail.com';
```

4. Replace the UUID placeholder with the confirmed UUID from the previous step. Run the whole transaction in the target project's SQL Editor. An incorrect UUID or an unverified account will abort before existing grants are changed.

```sql
begin;
lock table public.admin_users in exclusive mode;
do $editor$
declare
  editor_id uuid := 'CONFIRMED_AUTH_UUID';
begin
  perform 1 from auth.users
  where id = editor_id
    and lower(email) = 'couplesmart751@gmail.com'
    and email_confirmed_at is not null
    and (banned_until is null or banned_until <= now())
  for share;
  if not found then
    raise exception 'Confirmed eligible editor UUID not found';
  end if;

  insert into public.admin_users (user_id)
  values (editor_id)
  on conflict (user_id) do nothing;

  delete from public.admin_users where user_id <> editor_id;

  if (select count(*) from public.admin_users) <> 1 then
    raise exception 'Expected one editorial grant';
  end if;
end
$editor$;
select a.user_id, u.email
from public.admin_users a
join auth.users u on u.id = a.user_id;
commit;
```

5. Sign in at [the local site](http://127.0.0.1:5173/) with the verified editorial account. Check the dashboard counts against the article list. Create one clearly labeled temporary test article, add French and English content, verify search, category filtering and preview, save and edit it, publish and unpublish it, then delete it. Use a separate verified reader session to check draft isolation, published reader access, translation and French fallback, edits after refresh, removal after unpublishing, and editorial-route denial. Verify anonymous access is denied. Record results without credentials or tokens.
6. The Flutter reader defaults to disabled. Add `--dart-define=ENABLE_RELATIONSHIP_ARTICLES=true` to the otherwise unchanged test build command and retain the existing Supabase project configuration. Confirm the reader lifecycle before enabling the feature for a release.
