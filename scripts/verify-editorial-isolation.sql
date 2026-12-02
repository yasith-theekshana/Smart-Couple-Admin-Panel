-- Run on a disposable local database after the foundation and article migrations.
begin;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('73000000-0000-4000-8000-000000000001', 'article-editor@example.invalid', now(), '{}'),
  ('73000000-0000-4000-8000-000000000002', 'household-owner@example.invalid', now(), '{}');
insert into public.profiles (id, username)
  values ('73000000-0000-4000-8000-000000000002', 'Owner')
  on conflict (id) do nothing;
insert into public.couples (id, name, created_by) values
  ('73000000-0000-4000-8000-000000000003', 'Private fixture household', '73000000-0000-4000-8000-000000000002');
insert into public.couple_members (couple_id, user_id, role) values
  ('73000000-0000-4000-8000-000000000003', '73000000-0000-4000-8000-000000000002', 'owner');
insert into public.admin_users (user_id) values ('73000000-0000-4000-8000-000000000001');

set local role authenticated;
set local request.jwt.claim.sub = '73000000-0000-4000-8000-000000000001';
do $$ begin
  assert public.is_article_admin();
  assert not exists (select from public.couples where id = '73000000-0000-4000-8000-000000000003');
  assert not exists (select from public.couple_members where couple_id = '73000000-0000-4000-8000-000000000003');
  assert not exists (select from public.profiles where id = '73000000-0000-4000-8000-000000000002');
  assert not has_column_privilege(current_user, 'public.relationship_articles', 'published_at', 'UPDATE');
end $$;

reset role;
delete from public.admin_users where user_id = '73000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
  assert not public.is_article_admin();
end $$;

reset role;
set local role anon;
do $$ begin
  assert not has_table_privilege(current_user, 'public.relationship_articles', 'SELECT');
  assert not has_function_privilege(current_user, 'public.is_article_admin()', 'EXECUTE');
end $$;
rollback;
