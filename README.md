# SmartCouple Admin Panel

Independent editorial web application for the SmartCouple Flutter app. It uses Supabase Auth and the existing relationship article Data API. React, TypeScript, Vite and Tailwind CSS provide the frontend. React Router handles routes, TanStack Query handles server state, React Hook Form and Zod validate forms, and React Markdown renders previews.

## Local development

Use Node 24 LTS and npm. Copy .env.example to .env.local, set the approved Supabase URL and public client key, then run:

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

Install Chromium with `npx playwright install chromium` before the first browser run. The suite intercepts Supabase HTTP calls with disposable fixtures. For real database testing, use the existing mobile project's disposable stack instructions in [BACKEND_INTEGRATION.md](BACKEND_INTEGRATION.md). Open [TEST_RESULTS.md](TEST_RESULTS.md) for the verification record.

## Source layout

- src/app.tsx defines routing, access checks and the administrator layout.
- src/features/auth owns authentication, session state and password recovery.
- src/features/articles owns editorial validation, API calls, listing, editor and preview.
- src/features/workspace.tsx contains the dashboard and settings. src/locales centralizes English and French.
- scripts contains the read-only catalog check and loopback-only lifecycle test.

Read [STATUS.md](STATUS.md) at the beginning of each development session. Append dated entries around phases, checkpoints, testing and blockers. See [SECURITY.md](SECURITY.md) and [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) before granting access or deploying.
