# Evidence: Build stage, Phase 2 â€” Database and Authentication

**Project:** ResearchFlow AI - Intelligent Research Management Assistant
**Stage:** Build
**Phase:** 2 â€” Database and Authentication
**Date:** 2026-12-01 (workspace date)

## Phase 2 work completed

- Read `AGENTS.md`, `docs/02-plan.md`, and the existing build evidence before implementation. Kept Phase 3 publication CRUD, Crossref, and reviewer AI out of scope.
- Installed `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.120.0, and Zod 4.6.7. Added Vitest 3.2.4 and PGlite 0.6.1 for credential-free validation.
- Added separate browser and request-scoped server Supabase clients. Added a Next.js 16 `proxy.ts` that refreshes sessions, verifies claims, protects workspace/API paths, and redirects unauthenticated page requests to `/login`.
- Added server-side identity verification in the workspace shell, email/password sign-in, sign-up and sign-out actions, an email confirmation callback, and responsive purple-white `/login` and `/register` pages.
- Added `supabase/migrations/20261201000000_phase_2_schema.sql` for projects, submissions, references, reviewer comments, revision tasks, and daily AI usage aggregates. The migration adds checks, indexes, timestamps, foreign-key cascades, and owner-scoped RLS policies for all six user-owned tables.
- Added `supabase/config.toml`, synthetic auth/schema tests, setup and migration instructions in `README.md`, and public URL/publishable-key/site URL placeholders in `.env.example`. No service-role key is used by the application and no credentials were added.
- Preserved the dashboard presentation. Its existing sample manuscript and deadline content is still synthetic and does not persist.

## Verification performed

| Check | Result |
|---|---|
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm test` | Passed: 2 files, 10 tests. Includes auth input/config validation and the migration executed in PGlite with synthetic users; verifies RLS isolation, ownership constraints, schema constraints, and deletion cascades. |
| `npm run build` | Passed. Auth pages, callback, and workspace routes compile; private pages are server-rendered on demand. |
| HTTP smoke check without credentials | `/` redirected to `/login?reason=unconfigured` (307); `/login` and `/register` returned 200. |
| Credentials / live provider | Project owner reports manually verifying live Supabase configuration, registration and email confirmation, authenticated dashboard access, logout, and successful re-login. Credentials and confirmation tokens were not recorded here. |
| Database | Project owner reports successful execution of the database migration and visibility of all six tables in Supabase. Migration SQL and RLS were also exercised in PGlite. Live cross-user RLS isolation was not tested. |

## Configuration required for live authentication

For local setup, copy `.env.example` to `.env.local`, set the Supabase project URL, publishable key, and app origin, enable Email auth, and allow the `/auth/callback` URL. Follow `README.md` for local CLI migration commands and reviewed remote migration steps. `.env.local` is ignored by Git. The live configuration and authentication flow above were owner-reported manual checks; they were not independently repeated as part of this evidence update.

## Phase 1 evidence retained (full record)

## Work completed

- Read `AGENTS.md`, `docs/01-understand.md`, and `docs/02-plan.md` before implementation. The project owner explicitly authorized Phase 1 and prohibited later backend work, commits, and pushes.
- Updated `AGENTS.md` to mark Build as current and require phase-limited implementation. Updated the lifecycle notes in `docs/01-understand.md` so it records the authorized Phase 1 boundary.
- Verified local tools: Node.js `v24.21.0`; npm `11.19.0`.
- Initialized the repository root as a Next.js App Router application with TypeScript, Tailwind CSS, and ESLint. Added npm scripts for linting and TypeScript checking and retained the generated lockfile.
- Built a responsive workspace shell and dashboard with synthetic manuscript, status, and deadline data; added navigation destinations for Dashboard, Manuscripts, Citations, Submissions, AI Reviewer Assistant, Deadlines, and Settings.
- Added mobile navigation, a keyboard skip link, semantic headings/table/navigation, and page metadata. Added placeholder pages that identify sections as future work.
- Added `.gitignore`, `.env.example`, local setup instructions in `README.md`, reserved application/integration/test/migration folders, and a `src/lib/README.md` describing the planned module boundary.
- Supabase and OpenAI configuration variable names are present as empty examples. No SDK clients, API calls, credentials, database, authentication, persistence, DOI lookup, or AI behavior were added.
- Preserved the existing `docs/` and Git history. No commit or push was made.
- Reviewed and refined the Phase 1 dashboard: manuscript titles now wrap within their cells, horizontal scrolling is contained to the manuscript table, and tablet/mobile layout rules keep the main content within its available width while retaining the purple-white design.
- Corrected the synthetic next-deadline summary from May 28 to Dec 10, 2026, matching the December 1 sample date, the “in 9 days” label, manuscript row, and agenda.
- Updated page metadata to identify ResearchFlow AI and describe its manuscript/reviewer workflow; added a matching purple ResearchFlow SVG application icon and removed the generic starter favicon.

## Verification performed

| Check | Result |
|---|---|
| `node --version` | `v24.21.0` |
| `npm --version` | `11.19.0` |
| `npm install` | Completed; 360 packages audited, 0 vulnerabilities reported by npm. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed; Next.js statically generated `/`, `/manuscripts`, `/citations`, `/submissions`, `/reviewer-assistant`, `/deadlines`, and `/settings`. |
| Desktop and tablet browser screenshots | Captured and visually reviewed at requested desktop/tablet window sizes. Desktop retains the dashboard layout; tablet stacks the manuscript panel and keeps the two supporting panels side by side. The manuscript table has its own horizontal scroll area. |
| Mobile browser screenshot | A screenshot was captured with a 390 px window request, but the local headless Chrome capture did not reliably apply the mobile viewport breakpoint. Mobile layout behavior is therefore not confirmed by this capture and still needs review in a browser with mobile viewport emulation. The in-app browser host was unavailable. |
| Synthetic deadline consistency | Verified against the sample date and agenda: Dec 10, 2026 is nine days after Dec 1, 2026 and matches the manuscript row and agenda deadline. |
| Favicon and metadata | Verified in the successful production build, which emitted the `/icon.svg` route. |

## Remaining unverified / intentionally deferred

- Desktop and tablet screenshots were reviewed. Reliable mobile viewport emulation and a manual keyboard/screen-reader audit remain unverified.
- Dashboard content is static synthetic demonstration content; the visible controls do not persist or update records.
- Supabase auth/database, row-level security, migrations, OpenAI requests, Crossref requests, cost controls, and deployment are not implemented or verified. `.env.example` only reserves variable names; `AI_ENABLED=false` is a placeholder and is not runtime-enforced in this phase.
- No unit, integration, or end-to-end tests were added or run. They remain later-phase work; the requested lint, type check, and production build passed.

## Launch locally

From the repository root, run `npm install`, then `npm run dev`, and open `http://localhost:3000`. Phase 1 does not require `.env.local` or provider credentials. For later integration work, copy `.env.example` to `.env.local` and populate secrets only in the local environment or host secret store; never commit real values.
