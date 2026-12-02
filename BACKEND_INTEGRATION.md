# Backend integration

Canonical contract in the Flutter repository: ADMIN_PANEL_INTEGRATION.md, supabase/migrations/20261129000800_relationship_articles.sql and supabase/verification/relationship_articles.sql. The project is rcloiccaojcbohrfcjxx at https://rcloiccaojcbohrfcjxx.supabase.co.

## Tables and permissions

- public.admin_users stores user_id (Auth UUID, cascade on user deletion) and granted_at. RLS is enabled, with no API role grants.
- public.is_article_admin() is executable by authenticated callers. It returns true for a confirmed-email Auth user present in admin_users.
- public.relationship_articles has UUID id, title_fr and title_en (160 characters), summary_fr and summary_en (500), content_fr and content_en (50,000, Markdown), category (free text up to 60), optional HTTPS cover_image_url (2,048), status (draft/published), author_id, published_at, created_at and updated_at. French content and category are required. Blank English and blank covers are written as SQL null.
- The API grants authenticated callers select and delete, and column-limited insert/update on content fields, cover, category and status. RLS permits writes only to article administrators and requires the author default to match the caller on insert. Administrator reads see all rows, verified readers see published rows, and anonymous users have no read grant. Triggers own published_at and updated_at.
- Writes use id and the last loaded updated_at as an optimistic lock. Returning one id confirms that the operation affected a row. A zero-row result requires revisiting the latest data.

## Mobile reader

The cover picker uploads JPEG, PNG or WebP files up to 5 MiB after the article form validates. Production migration `20261202000400_article_cover_storage.sql` provisions the `article-covers` bucket and restricts uploads to verified editorial administrators. Each file gets a unique key and its public HTTPS URL is stored in the existing `cover_image_url` column. The mobile reader uses that URL as before. Cover URLs can be read by anyone who knows them, including for drafts. Removing a cover unlinks it from the article. Files already uploaded remain in Storage for manual cleanup.

Production migration `20261202000300_article_language_selection.sql` allows English-only articles. The admin editor offers French, English, and Both and requires a complete title, summary, and body for each selected language. An existing partial English translation remains editable. Saving a single language stores null in the other translation's fields. Deploy the updated Flutter reader before publishing English-only articles to readers whose older app version assumes French fields are always present. The updated reader falls back field by field in either direction.

The Flutter publishedArticlesProvider queries relationship_articles with status=published. The list selects id, title_fr, title_en, summary_fr, summary_en, category, cover_image_url and published_at in published_at descending then id order in pages of 100. Detail adds both content fields, filters by UUID, and limits to one row. Each English field falls back to its French counterpart. Markdown images are suppressed in the mobile reader and this editor preview. The Flutter build flag ENABLE_RELATIONSHIP_ARTICLES defaults to false.

## Verification

Run the official relationship_articles.sql suite against a disposable local Supabase stack initialized from the canonical mobile migrations. The official suite rolls back its fixtures. For REST lifecycle checks, provision disposable confirmed administrator and reader accounts and an unconfirmed account on that stack, then export SUPABASE_LOCAL_URL, SUPABASE_LOCAL_PUBLIC_KEY, and SC_ADMIN_EMAIL/PASSWORD, SC_READER_EMAIL/PASSWORD, SC_UNVERIFIED_EMAIL/PASSWORD (each EMAIL and PASSWORD is a separate variable). Run `node scripts/verify-article-lifecycle.mjs`. It uses public credentials and individual sessions, requires a loopback URL, and deletes its article in a finally block. Remove the disposable users afterwards. To test on Android, use the same disposable stack with the reader flag enabled for that test build.

On the same disposable database, run `psql -X -v ON_ERROR_STOP=1 -f scripts/verify-editorial-isolation.sql` with the local PostgreSQL connection settings. It checks anonymous grants, revocation, timestamp protection and isolation from an unrelated fixture household.

Run [article-catalog.sql](scripts/article-catalog.sql) in an authorized SQL session for live object, policy, trigger and grant verification. [TEST_RESULTS.md](TEST_RESULTS.md) documents the production Data API probes and the limits of the current verification.
