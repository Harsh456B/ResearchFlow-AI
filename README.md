# ResearchFlow AI

A focused publication tracking workspace for an individual researcher. Build Phase 3 connects manuscript management to the Phase 2 Supabase database. Crossref and reviewer AI remain later work.

## Run locally

Requirements: Node.js 20.9 or newer, npm, and (for a local Supabase stack) Docker Desktop.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key. Set `NEXT_PUBLIC_SITE_URL` to the app origin (`http://localhost:3000` locally). Leave AI variables empty unless a later phase explicitly configures the AI integration.
3. Start the Next.js app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

Without Supabase credentials, the login and registration screens render, but auth actions show a setup message and private routes redirect to login. Restart the dev server after changing values. For production, provide `NEXT_PUBLIC_` values in the environment used to build the app because Next.js inlines these public variables into client bundles. Never commit `.env.local` or service-role credentials. The browser-visible publishable key is safe to expose only with the included RLS policies applied; no service-role client is used by this app.

## Supabase project setup

1. Create a development/test Supabase project. Before using real manuscript or reviewer content, decide whether Supabase hosting, region, access, retention, and deletion behavior are acceptable for that data.
2. In the project API settings, copy the Project URL and publishable key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Set `NEXT_PUBLIC_SITE_URL` to the same origin used to open the app.
3. Enable Email provider authentication. Set the Site URL to the app URL and add `http://localhost:3000/auth/callback` to the redirect URL allowlist for local email confirmation. Configure the equivalent deployed HTTPS callback before deployment.
4. Restart `npm run dev` after changing environment variables. Use `/register` to create an account; if email confirmation is enabled, confirm through the provider email before signing in.

`.env.example` contains placeholders only. Do not put real credentials in source, screenshots, logs, or examples. `SUPABASE_SERVICE_ROLE_KEY` is intentionally not needed by the application and must never be exposed in the browser. The database client uses each request's Supabase session so Postgres RLS remains the final user-data boundary.

## Database migrations

The migration in `supabase/migrations/` creates the planned MVP tables and constraints, indexes, update timestamps, and owner-scoped policies. Auth identities remain in Supabase-managed `auth.users`; manuscript content is separate and cascades when its owning user or parent record is deleted.

For a local database, install the Supabase CLI using the [official CLI instructions](https://supabase.com/docs/guides/local-development/cli/getting-started), ensure Docker Desktop is running, then use:

```sh
npx supabase start
npx supabase db reset
```

`db reset` applies migrations from scratch and deletes/recreates the local database. It is for local development only. For an intentionally selected development or staging project, authenticate and link the CLI, review the pending migration list, then run `npx supabase db push --dry-run --remote` followed by `npx supabase db push --remote`. Do not use remote reset on a project with data you need to keep. Do not push migrations from this task.

The migration tests use PGlite (an in-memory Postgres-compatible engine) with synthetic users. They exercise the real SQL policies and constraints without Supabase credentials. A full local Supabase stack or hosted project was not required for those tests; confirm the migration in a local Supabase stack and a dedicated test project before pilot use.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

## Manuscript management

After signing in, open **Manuscripts** to create, view, edit, archive/restore, or delete your records. Search matches manuscript titles; status, archive visibility, sort field, and sort direction are available above the list. The dashboard's **New manuscript** button opens the creation form. The API uses the current Supabase session and filters operations by the verified user; the database RLS policies remain enabled. Archive sets `archived_at` and preserves the manuscript's workflow status. Delete asks for confirmation and cascades to linked submissions and their dependent records.

For manual live CRUD verification, use a dedicated test account and synthetic titles/details in a development or test Supabase project. Create a manuscript, confirm it appears in the list and dashboard navigation, open it, edit and save the title/description/status, search and filter it, archive it and check the Archived list, restore it, then delete it after the confirmation prompt and confirm it no longer appears. To check user scoping, sign in as a second test account and confirm the first account's synthetic record is not listed and its detail URL returns not found. Do not use confidential manuscript content for this check.

## Application structure

- `src/app/` contains App Router pages, authenticated manuscript API routes, auth actions, callback handling, and global styles.
- `src/components/` contains shared workspace, auth, and manuscript UI.
- `src/lib/supabase/` contains browser/server clients, public config, and server-side identity checks.
- `src/lib/schemas/` contains Zod auth and manuscript validation.
- `supabase/migrations/` contains versioned SQL; `tests/` covers schema/RLS, auth, and manuscript validation/CRUD.
- Crossref DOI verification and reviewer AI task drafting are not implemented yet. Manuscript CRUD is available in Phase 3; submission, citation, reviewer-comment, and revision-task workflows remain future scope.
