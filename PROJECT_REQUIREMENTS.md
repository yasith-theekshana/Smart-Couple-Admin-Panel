# Project requirements

The independent SmartCouple administrator app manages global relationship articles through the existing Supabase project. The app includes protected dashboard, article list, create, edit, preview and settings routes, with sign-in, local sign-out and password recovery. Authorized editors can search, filter, sort and page through articles, save drafts, publish, edit published articles, unpublish and confirm permanent deletion.

French title, summary and Markdown body are required. English fields are independently optional. The database accepts free-text categories. The editor suggests established values and preserves existing custom categories. The interface supports French and English, and its preference is stored in this browser. Covers use HTTPS URLs. Image upload is a future enhancement that requires an approved storage design.

The editorial panel has no household features, user management, public registration or administrator assignment interface. The existing Flutter repository owns the shared database migrations and mobile feature flags. Production schema changes, role assignment, public release, and GitHub pushes require owner approval.
