-- Run read-only in an authorized PostgreSQL session on the target project.
begin read only;
select version from supabase_migrations.schema_migrations
where version = '20261129000800';
select n.nspname, c.relname, c.relrowsecurity, c.relacl
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('admin_users', 'relationship_articles');
select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef, p.proconfig, p.proacl
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where (n.nspname, p.proname) in (('public', 'is_article_admin'), ('smartcouple_private', 'set_article_publication'));
select tablename, policyname, roles, cmd, qual, with_check from pg_policies
where schemaname = 'public' and tablename in ('admin_users', 'relationship_articles')
order by tablename, policyname;
select event_object_table, trigger_name, event_manipulation, action_statement
from information_schema.triggers
where event_object_schema = 'public' and event_object_table = 'relationship_articles';
select table_name, grantee, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public' and table_name in ('admin_users', 'relationship_articles')
  and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type, column_name;
rollback;
