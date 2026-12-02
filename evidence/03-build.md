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

## Phase 6 — AI Reviewer Assistant (2026-12-01)

### Work completed

- Read `AGENTS.md`, `docs/02-plan.md`, and the complete prior build evidence. Read the installed Next.js Route Handler guide before adding handlers. Work stayed within the approved selected-comment-to-user-reviewed-task scope; Phase 7 was not started.
- Added authenticated reviewer-comment create/list/edit/delete routes and revision-task create/list/edit/delete routes. Records are linked to a submission; API reads use the signed-in session and existing ownership RLS. Deleting a comment preserves linked tasks and clears their comment link. Task state, manual/accepted-AI source, and optional deadlines are editable.
- Replaced the AI Reviewer Assistant placeholder with responsive dashboard UI for manuscript selection, reviewer comments, manual tasks, due dates, task completion/reopening, and comment/task deletion. AI output appears as a temporary, editable draft. Each task is persisted only after the user selects **Review and accept task**; discard leaves no task record.
- Added a server-only OpenAI TypeScript SDK adapter using one Responses API request with a strict JSON schema, `store: false`, a bounded input, an output-token limit, a 25-second SDK timeout, and automatic retries disabled. Only the selected comment body is sent; manuscript text, other comments, reviewer labels, account data, prompts, and generated drafts are not saved in ResearchFlow or logged. Generated data is schema-validated before being returned to the browser.
- Added a required per-request opt-in and an in-product provider-data notice. The notice reports OpenAI's documented default API training and abuse-monitoring behavior and links to current data controls. OpenAI's default API guidance says content is not used for training unless the customer opts in; abuse-monitoring logs may contain request content and are retained up to 30 days, subject to legal/safety exceptions. These terms and account controls can change and must be checked before use. References reviewed: [Responses text generation](https://developers.openai.com/api/docs/guides/text), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses), [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data), and [API pricing](https://platform.openai.com/pricing/).
- Added fail-closed configuration for `AI_ENABLED`, provider, model, API key, service-role key, input/output limits, daily request cap, monthly spend cap, per-million input/output prices, and pricing verification date. Prices must have been checked within the last 30 days. No model, rate, spend limit, or credential is populated by default. AI remains unavailable while configuration is incomplete.
- Added an atomic usage reservation/reconciliation migration. It serializes per-user reservations, blocks daily/monthly cap violations before a provider request, tracks aggregate token and cost quantities only, and releases unused reservations on failure. Authenticated clients cannot execute the usage RPCs or insert/update/delete their counters; only the server-side service-role client can invoke these narrow functions. The service-role key is never sent to the browser. Accepted AI task records are separate from these usage counters and follow normal user-owned task RLS.
- Added mocked adapter/unit coverage and PGlite integration coverage for transient drafts, explicit persistence after acceptance, reviewer comment updates/deletion, task deadline/completion behavior, RLS visibility, counter reservation/reconciliation, and rejection of authenticated usage-counter edits. Updated README setup, privacy, configuration, and manual verification guidance plus `.env.example` placeholders.

### Verification performed

| Check | Result |
|---|---|
| `npm test` | Passed: 5 files, 33 tests (22 unit tests and 11 PGlite integration tests). AI responses are injected mocks; no OpenAI API request or charge occurred. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Next.js emitted the reviewer-comment, revision-task, and AI drafting API routes and built `/reviewer-assistant`. |
| Phase 6 database migration | Applied in PGlite integration tests, including usage RPC grants, denial of direct authenticated counter mutation, and reservation/reconciliation scenarios. Not applied to hosted Supabase. |
| OpenAI integration | The adapter was exercised with mocked responses only. No model was selected or configured here, and no live API call was made. Current pricing was reviewed for configuration guidance but no rate was selected or copied into defaults. |

### Remaining unverified / limitations

- Live Supabase authentication/RLS, hosted migration application, real browser interaction, keyboard/screen-reader behavior, and responsive visual review remain unverified. The README has a synthetic-data manual checklist for these scenarios.
- No live OpenAI request, provider outage, configured budget, usage estimate from a provider response, retention-control setting, or paid call was exercised. Verify selected model availability, official rates, provider data controls, the service-role key handling, and a deliberately small budget before enabling AI. If safe configuration cannot be maintained, keep AI disabled and use manual task entry.
- `npm install openai` reported three dependency audit findings (one moderate and two critical); they were not triaged or automatically changed during this phase.
- Earlier Phase 1–5 work and limitations remain preserved above. No credentials or confidential reviewer content were added to source or evidence. Phase 7 was not started. No commit or push was made.

### Phase 6 dependency-audit follow-up (2026-12-01)

- Ran `npm audit` against the registry. The original report traced the moderate findings to `@vitest/mocker@3.2.4`, pulled by `vitest@3.2.4`, and the two critical findings to `tinypool@1.1.1`, also pulled by Vitest. The mocker advisories covered redirect-mock path traversal/arbitrary file read (GHSA-82fw-gwwq-j7x9) and unauthenticated manual-mock code injection (GHSA-qxg6-89mg-rqv8). The tinypool advisories covered worker-option prototype pollution leading to code execution (GHSA-5gmw-xhrv-c9v3 and GHSA-85c8-ppgw-ccpr). npm summarized the original tree as 1 moderate and 2 critical vulnerabilities.
- `npm audit fix --dry-run` proposed only the latest compatible Vitest 3 release (3.2.7) and still reported all three vulnerability findings. Advisory records show the needed fixed Vitest/mocker line is 4.1.12; the vulnerable tinypool dependency is removed from that resolved Vitest tree. Updated the development-only `vitest` range from `^3.2.4` to `^4.1.12` using a normal explicit npm install. No force update was used.
- Renamed the Vitest config from `vitest.config.ts` to `vitest.config.mts` after Vitest 4 surfaced a non-failing warning about ESM syntax in a CommonJS-interpreted config. The `.mts` config kept the same aliases and test options and removed the warning on rerun.

| Follow-up check | Result |
|---|---|
| `npm audit` after update | Passed: 0 vulnerabilities. Resolved tree has `vitest@4.1.12` and `@vitest/mocker@4.1.12`; `tinypool` is no longer present. |
| `npm test` | Passed: 5 files, 33 tests. No config-loader warning on final run. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Existing routes, including `/reviewer-assistant`, built successfully. |

The security updates are limited to development test tooling and its lockfile resolution; application/runtime dependencies and feature source were not changed for this audit. No credentials were accessed or recorded. No commit or push was made, and Phase 7 was not started.

### Phase 6 provider extension — Groq (2026-12-01)

- Extended the existing Phase 6 AI provider boundary to support `AI_PROVIDER=openai` or `AI_PROVIDER=groq`. Preserved the OpenAI Responses adapter. Added the official `groq-sdk` dependency and a server-only Groq Chat Completions adapter using strict JSON Schema output, one selected comment, bounded output tokens, an abort signal/timeout, and disabled SDK retries. Provider API keys remain server-only (`OPENAI_API_KEY` / `GROQ_API_KEY`); `.env.example` contains empty placeholders only.
- Added Groq configuration validation: Groq is enabled only for the documented strict Structured Outputs models `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, and `meta-models/muse-spark-open`. The server validates every provider response against the existing Zod task schema before returning it. Existing authentication, per-request opt-in, atomic daily/monthly reservation and reconciliation, request/input/output bounds, user-scoped reads, and manual task creation remain in place. AI tasks remain transient until explicit user acceptance; there is no automatic persistence.
- Added a provider-specific privacy notice and consent label. For Groq, it says inference content is not retained by default, may be temporarily logged for reliability/abuse monitoring up to 30 days (or longer if legally required), and usage metadata that excludes content is retained. For OpenAI, the existing Responses API storage-disabled notice remains. Both notices link to the respective provider's data controls.
- Verified the official Groq [Structured Outputs guide](https://console.groq.com/docs/structured-outputs), [Rate Limits guide](https://console.groq.com/docs/rate-limits), [Supported Models and model pricing](https://console.groq.com/docs/models), and [Your Data guide](https://console.groq.com/docs/your-data). The docs list the four allowed models for strict JSON Schema; the GPT-OSS 20B and 120B Free-plan rate-limit view lists 30 RPM, 1,000 RPD, 8,000 TPM, and 200,000 TPD. Groq says rate limits are organization-wide, model/tier specific, and exact account limits are visible in the console; these provider caps do not replace ResearchFlow's per-user caps. Rates and limits can change, so no model price or spend limit is set in the example config. Groq documents default non-retention for inference content with reliability/abuse logging exceptions; the in-app notice conveys this.
- Added a mocked Groq SDK adapter test, including expected strict schema request shape, usage mapping, and rejection of invalid output. No Groq or OpenAI API call was made and no generated AI result was fabricated. No `.env.local` contents were read or copied; only empty `.env.example` values were edited.
- Updated README provider setup, model/rate-limit notes, privacy behavior, mock-test disclosure, and manual verification guidance. No Phase 7 work, commit, or push was performed.

| Extension check | Result |
|---|---|
| `npm test` | Passed: 5 files, 34 tests. The Groq SDK adapter was exercised with a mocked client; no external provider request or charge occurred. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Next.js compiled and emitted the existing authenticated AI drafting and reviewer workspace routes. |
| `npm audit` | Passed: 0 vulnerabilities. |
| Live Groq/OpenAI or hosted Supabase | Not performed. Provider credentials, account tier/limits, model availability in a live account, hosted migrations, and live UI consent/privacy behavior remain unverified. |

No credentials or confidential reviewer content were accessed or recorded. Earlier phase evidence and limitations remain unchanged.

### Owner-reported live verification (2026-12-01)

The project owner reports successfully applying the Phase 6 migration to hosted Supabase; creating a reviewer comment; manually creating and completing a revision task; confirming the AI-disabled fallback; and using live Groq with `openai/gpt-oss-20b` to generate three revision-task drafts. The owner confirmed acceptance and persistence of one AI task and discarded another unaccepted draft. These results are owner-reported and were not independently reproduced during this finalization. No live OpenAI verification is claimed, and no additional live AI requests were made.

The earlier limitations remain: live OpenAI behavior and other provider/error/budget scenarios, hosted auth/RLS beyond the reported migration, and accessibility/responsive review were not verified here. Phase 7 was not started.

## Phase 7 — Deadline Management (2026-12-02)

### Work completed

- Re-read `AGENTS.md`, `docs/02-plan.md`, and the full build evidence before starting Phase 7. Read the installed Next.js App Router Route Handler guide before adding the deadline endpoint. Work was limited to deadline management; Phase 8 was not started.
- Replaced the Deadlines placeholder with an authenticated page and added `/api/deadlines`. The endpoint verifies the signed-in Supabase claims and queries expected decision dates, revision deadlines, and revision-task due dates through the existing request-scoped Supabase client and owner RLS. It does not use service-role credentials or accept user IDs from the browser. No schema migration was needed.
- Added list and month calendar views, filters for manuscript, deadline type, and deadline classification, and Overdue, Due today, Upcoming, and Completed groups. Submission links target the corresponding submission card; task links open the reviewer-task workspace. Terminal submission statuses, completed tasks, and archived manuscript records are classified Completed.
- Preserved the purple-white workspace styling and added responsive layouts for the controls, list, and calendar. Date-only records are read from the persisted ISO date component (dates are stored by existing flows at UTC noon); classification compares `YYYY-MM-DD` keys, while today and calendar navigation use the browser's local calendar date to avoid UTC-midnight date shifts.
- Added unit tests with synthetic date values for overdue/today/upcoming/completed boundaries and date-only key handling. Added README manual verification steps for synthetic records, filters, links, account isolation, and timezone changes.

### Verification performed

| Check | Result |
|---|---|
| `npm test` | Passed: 6 files, 36 tests. Deadline classification tests use synthetic dates; no hosted Supabase request was made. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed. Next.js emitted dynamic `/deadlines` and `/api/deadlines` routes. |
| Live Supabase, browser, and timezone verification | Not performed. Follow the synthetic-data manual checklist in `README.md`; hosted auth/RLS behavior, visual/keyboard review, and behavior after changing browser timezone remain unverified. |

No credentials or confidential manuscript data were accessed or recorded. No commit or push was made. Phase 8 was not started.

### Owner-reported live verification

The project owner reports that the list view showed the Example Journal revision deadline (example date) as Upcoming and “Example completed task” (example date) as Completed; the calendar showed both entries on their correct December dates; combined manuscript, deadline-type, and status filters returned only the Example Journal revision deadline; and **Open submission** navigated to the correct Example Journal record. These are owner-reported checks and were not independently reproduced in this run.

Live expected-decision dates, Overdue and Due today classification, the **Open task** link, and behavior after changing the browser time zone remain unverified. Other hosted Supabase, browser, keyboard/accessibility, and responsive behavior remain unverified as described above. No credentials or confidential manuscript content were accessed or recorded. Phase 8 was not started.

### Phase 7 finalization checks (2026-12-02)

| Check | Result |
|---|---|
| `npm test` | Passed: 6 files, 36 tests. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed; production build emitted `/deadlines` and `/api/deadlines`. |

These are local automated checks; they do not independently verify the owner-reported live results or the remaining unverified live scenarios above.

## Phase 8 — Live Dashboard Integration (2026-12-02)

### Work completed

- Re-read `AGENTS.md`, `docs/02-plan.md`, and the complete existing build evidence. Read the installed Next.js Route Handler guide before adding the dashboard endpoint. Work stayed within the authorized dashboard integration; the official Test stage was not started.
- Replaced the dashboard's sample metrics, names, dates, and trends with data loaded from a new authenticated `/api/dashboard` route. It uses the request-scoped Supabase client, verifies the signed-in claims, scopes manuscript/submission/task queries to that owner, and leaves existing RLS in force. No credentials or service-role client are used.
- Added live counts for non-archived active manuscripts, submissions with `under_review` status, and open revision tasks. Labels state exactly what each count includes. Recent active manuscripts are ordered by `updated_at` and link to their manuscript records.
- Built dashboard deadlines from expected-decision dates, submission revision deadlines, and task due dates using the shared date-only and `classifyDeadline` logic. The next deadline and up to three Coming up entries include Due today and Upcoming only; overdue and Completed entries are excluded. Links target the matching submission or revision task.
- Added loading, retryable request-error, and empty-list states while keeping the existing purple-white dashboard cards, panels, and responsive layout. Updated README instructions for synthetic manual verification.
- Added synthetic unit coverage for the three totals, recent active manuscripts, nearest actionable deadline ordering with completed/overdue exclusion, and empty data.

### Verification performed

| Check | Result |
|---|---|
| `npm test` | Passed: 7 files, 39 tests, including dashboard helper tests. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed; production build emitted dynamic `/api/dashboard` and `/` routes. |

Live Supabase requests, account isolation in a hosted environment, browser navigation, visual/responsive review, and live empty/error behavior were not performed. Automated tests use only synthetic records and do not verify hosted RLS. Earlier phase evidence and limitations are preserved. No credentials or confidential manuscript content were accessed or recorded. No commit or push was made; the official Test stage was not started.

### Owner-reported dashboard browser check (2026-12-02)

The project owner reports that the dashboard showed 1 active manuscript, 0 under-review submissions, and 1 open revision task. “Synthetic Manuscript Example” appeared in Recent manuscripts. The Example Journal revision deadline (example date) appeared as Next deadline and in Coming up. The completed revision task was absent from Coming up. These browser results are owner-reported and were not independently reproduced during this finalization.

Link clicks, live empty/error states, and cross-user isolation remain unverified for this dashboard check. The automated checks below use synthetic data and do not independently confirm these live results.

### Phase 8 finalization checks (2026-12-02)

| Check | Result |
|---|---|
| `npm test` | Passed: 7 files, 39 tests. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed; production build emitted dynamic `/api/dashboard` and `/` routes. |

These are local automated checks and do not start the official Test stage. The owner-reported browser results and stated unverified scenarios remain as described above.

### Phase 8 hydration fix (2026-12-02)

- Fixed the dashboard header date mismatch: the server rendered `WEDNESDAY, 2 DECEMBER 2026` while the browser rendered `WEDNESDAY, DECEMBER 2, 2026`. The header now renders the stable label `TODAY` in server HTML and the initial client render. After mount, a scheduled browser update appends the date formatted with the browser's locale and local time zone. No hydration-warning suppression was added. Deadline classification continues to use the browser's local date through `localDateKey(new Date())`.
- Tried to inspect and freshly reload the dashboard in the browser twice. Browser verification could not be completed because the computer-use connection reported `Computer Use native pipe is unavailable: failed to connect native pipe: The system cannot find the file specified.` Therefore the corrected label after hydration and absence of a hydration warning have not been visually confirmed in a browser.

| Follow-up check | Result |
|---|---|
| `npm test` | Passed: 7 files, 39 tests. |
| `npm run lint` | Passed. The first run flagged synchronous state setting inside an effect; the post-mount date update was scheduled with `requestAnimationFrame`, and lint passed on rerun. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed; production build emitted dynamic `/api/dashboard` and `/` routes. |
| Fresh dashboard browser reload | Not verified: computer-use browser connection failed as described above. |

These automated results are local checks and do not independently verify hydration in a live browser. The official Test stage was not started, and no push was made.
