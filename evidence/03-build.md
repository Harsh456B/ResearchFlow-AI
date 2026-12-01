# Evidence: Build stage, Phase 2 — Database and Authentication

**Project:** ResearchFlow AI - Intelligent Research Management Assistant
**Stage:** Build
**Phase:** 2 — Database and Authentication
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

## Phase 3 — Manuscript Management (2026-12-01)

### Work completed

- Re-read `AGENTS.md`, `docs/02-plan.md`, and this evidence before implementation. Limited work to manuscript management; submission, citation, Crossref, and reviewer AI flows were not added.
- Connected the Manuscripts UI to authenticated same-origin API routes backed by the existing request-scoped Supabase client. Each operation verifies the Supabase identity, filters by that user's ID, and remains subject to the existing `projects` RLS policy. No service-role client is used.
- Implemented create, list/view, edit, confirmed delete, archive, and restore against the approved `projects` fields: title, description, status, archive timestamp, and timestamps. Archive/restore changes `archived_at` and preserves the manuscript workflow status.
- Added title search, status and archive visibility filters, and sorting by updated date, created date, title, or status in either direction. Added loading, empty, success, and safe error states.
- Reviewed the owner-reported search plus status-filter no-match behavior. The list could accept overlapping requests and let an older response overwrite results for the latest filters; added a latest-request guard. This is a code-level mitigation, not a live verification of search/filter behavior.
- Added responsive purple-white manuscript list, detail, and create/edit forms. The dashboard's New manuscript button now opens the creation form.
- Added Zod unit coverage and synthetic PGlite integration coverage for manuscript CRUD and archive/restore. Updated README usage and manual live CRUD verification steps.

### Verification performed

| Check | Result |
|---|---|
| `npm test` | Passed: 2 files, 14 tests. Includes 8 unit tests and 6 PGlite integration tests; synthetic CRUD and archive/restore checks passed. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Next.js compiled `/api/manuscripts`, `/api/manuscripts/[id]`, `/manuscripts`, `/manuscripts/new`, and `/manuscripts/[id]` as dynamic routes. |
| Owner-reported live manuscript CRUD | Project owner manually verified live manuscript creation, viewing, editing, archive and restore, listing, and deletion. The owner reported that a combined search and status filter initially showed no matches and the manuscript appeared after resetting filters. The request-ordering mitigation above was made after reviewing the code; live search/filter behavior has not been re-verified. |
| Cross-account isolation | Not tested live. Server-side identity scoping and database RLS are present; a second-account isolation check remains unverified. |
| Credentials / `.env.local` | `.env.local` matches the `.gitignore` environment-secret rule and is not tracked. No credentials are recorded in evidence. |

All test records were synthetic. No credentials, confirmation tokens, or confidential manuscript data were added to evidence. Phase 1 evidence, including the mobile viewport limitation, and the Phase 2 owner-reported live auth/migration results above are retained.

## Phase 4 — Citation Management and Crossref DOI Integration (2026-12-01)

### Work completed

- Read `AGENTS.md`, `docs/02-plan.md`, and the full existing build evidence before starting Phase 4. Read the installed Next.js Route Handler guidance before adding API routes.
- Connected Citations to the existing authenticated Supabase `references` table. Added create/list/search/filter-by-manuscript/edit/delete routes and a responsive UI with manual forms, loading/error/empty/success states, and all planned bibliographic fields.
- Citation records are associated with one manuscript. Existing RLS policies govern access through manuscript ownership; route handlers use the request-scoped session and no service-role key. DOI values are normalized, and the Phase 4 migration adds a case-insensitive unique index per manuscript.
- Added an explicit server-side Crossref DOI lookup with an eight-second timeout, input normalization, safe handling of not-found/unavailable/malformed responses, metadata mapping, comparison against populated citation fields, and status persistence for saved citations. Crossref metadata stays a suggestion: the user must choose **Use Crossref metadata** before it is copied to the form and save it separately. Manual entry remains usable for missing records and outages.
- Added optional server-only `CROSSREF_MAILTO` configuration and documented manual verification steps in `README.md`. The Crossref REST API and its access guidance were reviewed: [REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) and [Access and authentication](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/). No Crossref API key is required or configured.
- Added citation validation and unit tests with mocked Crossref success, mismatch, not-found, unavailable, malformed, and invalid-DOI cases. Added PGlite integration coverage for the citation migration, manuscript association, case-insensitive DOI uniqueness, and saving a DOI status from a mocked Crossref response without replacing the citation fields.

### Verification performed

| Check | Result |
|---|---|
| `npm test` | Passed: 3 files, 22 tests (14 unit and 8 database integration tests). Crossref HTTP behavior used mocked responses; no live Crossref request was made by the test suite. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Build emitted authenticated `/citations` and `/api/citations` routes, including DOI lookup and verification endpoints. |
| Live Supabase / Crossref checks | Not performed in this phase turn. Apply the Phase 4 migration and follow the manual test steps in `README.md` using a dedicated test project/account and public DOI. |
| Owner-reported Phase 4 manual verification | The project owner reports successfully applying the Phase 4 database migration; looking up DOI `[public DOI redacted]` live through Crossref; retrieving metadata for “Example article title,” *Example Journal*, 2015; confirming and populating metadata; creating and listing a citation; rejecting a duplicate DOI; and editing and deleting a citation. These are owner-reported outcomes, not independently reproduced in this run. Other live scenarios remain unverified. |

No credentials or confidential manuscript content were added. Automated citation records are synthetic; Crossref responses in tests are mocked. Existing Phase 1, Phase 2, and Phase 3 evidence above is retained. Phase 5 work was not started. No commit or push was made.

## Phase 5 — Journal Submission Tracking (2026-12-01)

### Work completed

- Re-read `AGENTS.md`, `docs/02-plan.md`, and the complete existing build evidence. Read the installed Next.js Route Handler guide before adding API routes. Kept scope to journal submission tracking; reviewer AI and Phase 6 work were not started.
- Connected the Submissions page to the existing Supabase `submissions` table. The Phase 2 schema already provides manuscript association, journal name, version, submission/decision/expected-decision/revision dates, the seven planned statuses, timestamp triggers, cascade behavior, and owner-scoped RLS, so no additional migration was needed.
- Added authenticated same-origin list/create/update/delete endpoints using the request-scoped Supabase client and verified session claims. Queries are scoped through the owned manuscript relationship; writes rely on the existing `submissions` RLS policy. No service-role client or owner identifier from the request body is used.
- Added manuscript-linked submission forms and cards with journal/version, status, submission date, expected decision date, decision date, and revision deadline. Added a visual Planned → Submitted → Under review → Revision requested workflow with Accepted, Rejected, and Withdrawn terminal states.
- Added journal/version search, manuscript and status filters, and sorting by update, journal, status, and each date in ascending or descending order. Added loading, empty, success, and error states, confirmation before deletion, and responsive styling consistent with the existing purple-white theme.
- Added Zod input/filter validation for required journal/manuscript fields, allowed statuses, real calendar dates, and chronological submission/decision/revision dates. Added unit tests and synthetic PGlite integration coverage for submission CRUD, date persistence, manuscript association, RLS visibility, and cascade deletion of linked comments/tasks.
- Updated `README.md` with submission behavior and manual live verification steps.

### Verification performed

| Check | Result |
|---|---|
| `npm test` | Passed: 4 files, 27 tests (18 unit tests and 9 PGlite integration tests). Submission records and identities are synthetic; no hosted Supabase request was made by the test suite. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Next.js emitted dynamic `/submissions`, `/api/submissions`, and `/api/submissions/[id]` routes alongside existing application routes. |
| Live Supabase verification | Not performed in this phase turn. A manual checklist using a dedicated test project and synthetic manuscript/submission records is in `README.md`. Hosted authentication, live RLS behavior, and the UI workflow remain unverified. |

Earlier Phase 1–4 evidence and limitations are preserved above. No live submission scenario is claimed as passed. No credentials or real manuscript data were added to evidence. Phase 6 was not started; no commit or push was made.

### Owner-reported manual verification

The project owner reports manually verifying submission creation and manuscript association; the visual submission status workflow; status changes from Submitted to Under review and Revision requested; revision deadline updates; search and manuscript/status filters; and submission deletion. These are owner-reported results and were not independently reproduced in this run. No other live scenario is claimed as verified.
