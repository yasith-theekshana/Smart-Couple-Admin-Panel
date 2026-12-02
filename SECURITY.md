# Security

Vite variables are public build inputs. Set only the approved project URL and publishable key or legacy anonymous client key. Keep account passwords, database passwords, access tokens and Auth administration credentials out of the app and its hosting settings.

The route gate checks confirmed email and the database administrator RPC. It revalidates on focus and every 30 seconds while active. Article requests check the RPC again, and PostgreSQL grants and RLS enforce each operation. Sign-out is local to the browser session and clears protected query state. The UI calls only editorial tables and Supabase Auth. A user's pre-existing mobile access remains governed by household RLS and membership.

The preview discards raw HTML, suppresses Markdown images and allows only HTTPS links without credentials. Cover images request HTTPS without a referrer and expose no Supabase authorization headers. Use trusted cover hosts. Treat author-entered text as untrusted. Keep the Auth redirect allow-list restricted to exact approved callback routes.

Publish and unpublish only change status. Timestamp columns are server-controlled. The deletion dialog requires explicit confirmation. Optimistic concurrency prevents stale writes from silently overwriting a newer row.
