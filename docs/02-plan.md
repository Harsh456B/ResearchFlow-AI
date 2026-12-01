# Plan: ResearchFlow AI

**Project:** ResearchFlow AI - Intelligent Research Management Assistant
**Developer:** Harsh Bhogal
**Lifecycle stage:** Plan
**Timebox:** One developer, four weeks

## Planning decisions

This plan translates the Understand-stage problem hypotheses into a small implementation proposal. Pain points and success targets remain unvalidated until researchers try the product. Core scope is a single researcher's publication tracker with one bounded AI-assisted revision workflow and DOI metadata checks. AI writing, team collaboration, journal submission automation, and full reference-manager behavior are outside the one-month MVP.

### Core MVP

- Sign in to a private workspace.
- Create, edit, archive, and view manuscripts; create and update journal submission records with status and key dates.
- Add and edit bibliographic references linked to a manuscript; verify a DOI through Crossref and review returned metadata/differences before accepting changes. Keep manual entry available.
- Record reviewer comments; request AI-generated draft revision tasks, then accept/edit/discard proposals. Manual task creation is always available.
- View active manuscripts, submission states, open revision tasks, and upcoming deadlines; use basic project/reference search.
- Delete a manuscript and its dependent content; document where data is stored and how the user can request account/data deletion.
- Deploy a working private pilot and provide setup/use instructions.

### Stretch goals (only after core flows work)

- Portable data export.
- Advanced PDF-based retrieval-augmented generation (RAG), including full-text ingestion or question answering over papers.
- Journal recommendations based on manuscript content or journal profiles.
- AI summaries, literature reviews, citation generation, or any automated submission activity.

## Application architecture

Use a small full-stack web application: Next.js App Router with TypeScript provides the interface and same-origin API Route Handlers; Supabase provides authentication and managed PostgreSQL with row-level security. The browser and server communicate with the same application. Route handlers validate input and perform user-scoped database operations; database row-level security is the final tenant boundary. One server-side AI adapter handles reviewer-comment task drafting, and one server-side Crossref adapter handles DOI checks. Avoid separate microservices, vector databases, background workers, or job queues.

```text
Researcher browser
  | HTTPS; Supabase Auth session
  v
Next.js application (pages + API Route Handlers)
  | server-side Supabase client; validated, user-scoped requests
  v
Supabase Auth + PostgreSQL (RLS on every user-data table)

Core explicit-request adapters: Crossref DOI metadata lookup; AI provider
```

For the planned MVP, the Crossref and AI adapters are enabled core integrations. Crossref is contacted only on explicit DOI verification. The AI provider is contacted only when the user requests task suggestions for a selected reviewer comment.

Pages should use server rendering where practical. Client components are limited to interactive forms, filters, and status/task controls. Keep database access in a small server-side data-access layer and call it from route handlers and server-rendered pages as appropriate. Never expose the Supabase service-role key to the browser; prefer the user's authenticated session and RLS.

## Technology stack and rationale

| Area | Selection | Reason |
|---|---|---|
| Language and framework | TypeScript, React, Next.js App Router | One codebase for accessible pages and API routes reduces the overhead of separate frontend/backend projects. Next.js documents App Router pages and Route Handlers as its application and HTTP-handler conventions. |
| Styling | Tailwind CSS, with semantic HTML and accessible form controls | Fast consistent layout work for a short solo timebox; avoid building a custom component system. |
| Authentication and database | Supabase Auth + PostgreSQL, accessed through official Supabase JS/SSR clients | Managed sign-in and relational storage avoid building password handling and database operations from scratch; PostgreSQL row-level security supports per-user isolation. Requires explicit disclosure of the chosen provider and its data handling before real confidential manuscripts are entered. |
| Input validation | Zod at API boundaries | Shareable schemas and clear validation errors; do not trust browser validation alone. |
| AI client | Official OpenAI TypeScript SDK using the Responses API with Structured Outputs | Returns a constrained task-draft shape that the server validates before displaying; one direct request, no tools, files, or conversation history. The model remains a deployment setting and must be checked for availability, data handling, and price before enablement. |
| Unit/component tests | Vitest and React Testing Library | Lightweight tests for validation, formatting, and core UI behavior. |
| Browser tests | Playwright | Exercise the core user journey in a real browser. Keep the suite small. |
| CI | GitHub Actions with a pinned supported Node LTS major and lockfile-based install | Reproducible lint, type-check, test, and build checks on pushes and pull requests. |
| Hosting | Vercel for the Next.js app; Supabase hosted project for Auth/PostgreSQL | Low operational effort for a solo pilot. Confirm region, retention, access, cost, and provider terms before using real data. Preview deployments must use test data and non-production credentials. |

Use current stable compatible releases when implementation begins and commit the package lockfile. Avoid naming a patch version in this plan because dependencies will change before setup. Official references consulted: [Next.js App Router](https://nextjs.org/docs/app), [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers), [Supabase Next.js guide](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs), [GitHub Actions Node.js guide](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs).

## Frontend pages

| Route | Purpose | Core behavior |
|---|---|---|
| `/login` | Sign in / sign out entry | Supabase Auth; clear error states; no public registration unless needed for the pilot. |
| `/` | Research dashboard | Active manuscripts and submissions, submission status, open revision tasks, nearest due date, overdue/upcoming grouping, create action. |
| `/projects` | Manuscript list | Search, status filter, create, archive. |
| `/projects/new` | Create manuscript | Title required; optional description and manuscript status; optionally create an initial submission with journal and dates. |
| `/projects/[id]` | Manuscript workspace | Edit details; manage submission history and deadlines; linked references and DOI checks; reviewer comments, AI task suggestions, and revision tasks; delete with confirmation. |
| `/account` | Account and privacy | Explain storage provider and deletion/contact path; sign out. Account deletion can be manual/admin-assisted for the first private pilot if automated deletion is deferred and that limitation is disclosed. |

On small screens, use a compact navigation and readable stacked project cards. Ensure keyboard access, labels, focus states, and understandable validation messages.

## Backend modules

- **Authentication/session:** server-side session lookup and route protection via Supabase Auth.
- **Projects and submissions:** project CRUD/archive; submission CRUD, journal, lifecycle, and key dates; dashboard ordering/filtering.
- **References:** project-scoped CRUD, DOI normalization, Crossref lookup, metadata comparison, and explicit researcher acceptance.
- **Reviewer feedback and AI assistant:** comment CRUD; request structured draft tasks from one selected comment; researcher accepts/edits/discards suggestions; manual task CRUD/status updates always available.
- **External metadata adapter:** make a server-side HTTPS call to Crossref only for an explicit DOI check; handle timeout and schema drift as unavailable, without blocking manual citation CRUD.
- **AI usage controls:** server-only provider adapter, input/output limits, daily request/token ceilings, per-user opt-in, and graceful fallback.
- **Validation/errors:** Zod request schemas, consistent HTTP errors, safe user-facing messages.
- **Data access:** server-only Supabase client and small repository functions; rely on RLS as well as application checks.
- **External integrations:** isolated Crossref lookup and OpenAI task-drafting adapters, invoked only from their explicit user actions. Keep external calls out of core CRUD paths.

## Database schema and relationships

PostgreSQL tables, with UUID primary keys, `created_at` and `updated_at` timestamps, foreign keys, and row-level security enabled:

| Table | Important columns | Relationships / rules |
|---|---|---|
| `projects` | `id`, `owner_id` (auth user UUID), `title`, `description`, `status`, `archived_at`, timestamps | One owner has many projects. `owner_id` references `auth.users`. Manuscript status is limited to `idea`, `drafting`, `ready_to_submit`, or `archived`; publication status is tracked separately in submissions. |
| `submissions` | `id`, `project_id`, `journal_name`, `status`, `submitted_at`, `decision_due_at`, `decision_at`, `revision_due_at`, `version_label`, timestamps | Many submission attempts belong to one project. Status constrained to `planned`, `submitted`, `under_review`, `revision_requested`, `accepted`, `rejected`, `withdrawn`. A manuscript can have a later submission to another journal. |
| `references` | `id`, `project_id`, `title`, `authors` (text), `year` nullable, `journal` nullable, `volume`/`issue`/`pages` nullable, `doi` nullable, `url` nullable, `doi_check_status`, `doi_checked_at`, timestamps | Many references belong to one project; deleting project cascades. Normalize DOI before storage; optional unique `(project_id, doi)` where DOI is not null. Check status is `not_checked`, `matched`, `mismatch`, `not_found`, or `unavailable`; it records a metadata lookup outcome, not scholarly correctness. |
| `reviewer_comments` | `id`, `submission_id`, `round_label` nullable, `reviewer_label` nullable, `body`, `received_at`, timestamps | Many comments belong to one submission; deletion cascades. Reviewer labels are optional. |
| `revision_tasks` | `id`, `submission_id`, `reviewer_comment_id` nullable, `title`, `details` nullable, `status` (`open`/`done`), `due_at` nullable, `source` (`manual`/`ai_draft`), timestamps | Tasks belong to one submission and optionally derive from a comment. Project deletion cascades through submission; comment deletion sets `reviewer_comment_id` null. AI suggestions are stored only after user accepts them. |
| `ai_usage_daily` | `owner_id` (FK to `auth.users`, cascade on user deletion), `usage_date`, `request_count`, `input_tokens`, `output_tokens`, `reserved_cost`, `cost_estimate`, `updated_at` | One aggregate row per user/day; composite primary key `(owner_id, usage_date)`, RLS owner-only. Stores usage quantities for caps, never prompts or generated text; monthly cap is checked by summing that user's reserved/actual amounts for the current month. |

RLS policies must scope every select/insert/update/delete to the authenticated owner. For child tables, authorize through submission/project ownership; do not accept `owner_id` from an untrusted request body. Add indexes for `projects(owner_id, archived_at)`, `submissions(project_id, status, decision_due_at)`, child foreign keys, and searchable titles. Define cascade behavior in migrations and cover it in tests. Store timestamps consistently in UTC and render in the user's local time. Do not persist unaccepted AI suggestions or raw provider prompts/responses.

## API endpoints

All endpoints are same-origin `/api`, require an authenticated session, validate request bodies, and return only records visible to that user. Use `401` for unauthenticated access, `404` for unavailable/foreign-owned resources, `400` for invalid input, and `204` for successful deletes where appropriate.

| Method and path | Purpose |
|---|---|
| `GET /api/projects?query=&status=&includeArchived=` | List/search/filter current user's projects; dashboard can request due-date ordering. |
| `POST /api/projects` | Create project. |
| `GET /api/projects/:projectId` | Get one owned project. |
| `PATCH /api/projects/:projectId` | Update allowed project fields or archive/unarchive. |
| `DELETE /api/projects/:projectId` | Delete project and cascade child data after an explicit UI confirmation. |
| `GET /api/projects/:projectId/submissions` | List submission attempts and their key dates. |
| `POST /api/projects/:projectId/submissions` | Create submission record. |
| `PATCH /api/submissions/:submissionId` | Update target journal, submission status, version, and dates. |
| `DELETE /api/submissions/:submissionId` | Delete submission and its reviewer comments/tasks after confirmation. |
| `GET /api/projects/:projectId/references` | List linked references. |
| `POST /api/projects/:projectId/references` | Add reference. |
| `PATCH /api/references/:referenceId` | Edit reference. |
| `DELETE /api/references/:referenceId` | Delete reference. |
| `POST /api/references/:referenceId/verify-doi` | Query Crossref for the stored DOI, compare returned metadata with the record, and save check status/time; return differences for user review. Manual editing remains available on no match/outage. |
| `GET /api/projects/:projectId/reviewer-comments` | List reviewer comments. |
| `POST /api/projects/:projectId/reviewer-comments` | Add reviewer comment. |
| `PATCH /api/reviewer-comments/:commentId` | Edit comment. |
| `DELETE /api/reviewer-comments/:commentId` | Delete comment; linked tasks retain their project link and clear comment link. |
| `POST /api/reviewer-comments/:commentId/draft-tasks` | Send this selected comment to the configured AI provider and return structured, unpersisted task suggestions for review. |
| `GET /api/projects/:projectId/revision-tasks` | List revision tasks. |
| `POST /api/projects/:projectId/revision-tasks` | Add revision task. |
| `PATCH /api/revision-tasks/:taskId` | Edit task or mark open/done. |
| `DELETE /api/revision-tasks/:taskId` | Delete task. |

AI task drafting and Crossref DOI verification are core, explicit user actions. Neither may silently alter records. AI suggestions are not inserted until the user accepts them. A Crossref outage or unsupported DOI leaves the manual citation and task workflows usable.

## AI integration and citation verification plan

### AI reviewer assistant

Core AI function: take one researcher-selected reviewer comment and propose a short list of concrete revision tasks, each with a task title and concise action description. The user can accept, edit, or discard each suggestion. The request is initiated from that comment's view; never send the manuscript or other comments as hidden context. Label the results as AI drafts, not authoritative interpretation. If the provider is disabled, errors, or hits a limit, keep the comment visible and allow manual task entry.

Provider configuration is server-side only: `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `AI_MODEL` are supplied as environment secrets/configuration in development and the host. The model name is deliberately a deployment choice to verify against current provider availability, capability, terms, and pricing; no model or actual model use is claimed in this plan. Keep provider calls behind one small adapter; another provider is not part of the MVP. Use one direct Responses API call with a strict structured-output schema containing only task title and action description; validate again with Zod before returning suggestions. Do not enable tools, file search, or conversation state. OpenAI's [text generation guide](https://developers.openai.com/api/docs/guides/text) recommends the Responses API for direct model requests, and its [Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses) describes schema-constrained responses. Check the [official pricing page](https://platform.openai.com/pricing/) at implementation time; prices are not embedded here because model choice is pending.

Cost and abuse controls: require an authenticated user and per-user opt-in; cap comment input characters and response token count; configure `AI_MAX_INPUT_CHARS`, `AI_MAX_OUTPUT_TOKENS`, `AI_DAILY_REQUEST_LIMIT`, `AI_MONTHLY_SPEND_LIMIT_USD`, `AI_INPUT_PRICE_PER_1M_USD`, and `AI_OUTPUT_PRICE_PER_1M_USD`. Require price settings to match the selected model's current official rates; if missing or stale, fail closed and keep manual task entry. Atomically reserve the maximum bounded request cost against the daily/monthly caps before calling the provider; reject before the call when a cap is reached. Record only user ID, date, request count, input/output usage, reserved amount, and cost estimate needed for limits, not prompts or responses. Use provider-reported usage when available; treat missing usage conservatively and release or reconcile reservations on failure. Add a timeout, one attempt per click (no automatic retries), and return a clear error with manual fallback. No dollar estimate or default spend limit is specified until the model and a project budget are selected. Keep any generated draft transient until accepted; disclose that the selected comment is sent to the configured provider and present applicable provider data-handling/retention details before first use.

### Citation metadata

Core citation check: for a saved reference with a DOI, query Crossref's public REST API, compare returned title/authors/year/container title/DOI with saved fields, and show matched/mismatched/unavailable status plus differences. A user explicitly accepts any metadata update. Crossref records are deposited by members and trusted sources; a match indicates correspondence with a registered metadata record, not that every field is complete or correct. Report no match and provider errors without overwriting data. Do not fetch abstracts or full text. If no DOI exists or Crossref is unavailable, manual entry and editing remain fully usable; mark the record not checked/unavailable rather than implying verification. Use polite identification/contact email and avoid logging DOI payloads. Reference: [Crossref REST API](https://www.production.crossref.org/documentation/retrieve-metadata/rest-api/).

## Project folder structure

```text
.
├── AGENTS.md
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (workspace)/page.tsx
│   ├── (workspace)/projects/page.tsx
│   ├── (workspace)/projects/new/page.tsx
│   ├── (workspace)/projects/[projectId]/page.tsx
│   ├── (workspace)/account/page.tsx
│   └── api/...
├── components/             # shared accessible UI and domain forms
├── lib/
│   ├── supabase/           # browser and server clients
│   ├── data/               # server-only repositories
│   ├── schemas/             # Zod validation
│   ├── ai/                  # OpenAI adapter and usage caps
│   ├── crossref/            # DOI lookup and metadata comparison
│   └── utils/
├── supabase/
│   ├── migrations/
│   └── seed.sql             # synthetic demo records only
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── evidence/
├── .github/workflows/ci.yml
├── .env.example             # variable names and dummy values only
├── package.json
└── package-lock.json
```

Keep route handlers thin, domain/data operations testable, and secrets outside the repository. Add actual setup files only when implementation begins.

## Testing plan

- **Unit:** status/date formatting, DOI normalization, Zod constraints, API error mapping, and dashboard sorting. No network calls in unit tests.
- **Integration:** route handlers and repository behavior against a local/test PostgreSQL environment; exercise authenticated ownership, RLS, invalid payloads, project deletion cascades, and child-record isolation. Seed only synthetic data. If local Supabase setup consumes too much of the month, prioritize database policy tests and one CRUD integration path over a broad suite.
- **Integration:** verify DOI route behavior with mocked Crossref responses for match, metadata mismatch, no match, timeout, malformed response, and rate/availability error; verify manual entry and existing records survive all lookup failures. Mock AI provider responses for valid structured suggestions, malformed output, timeout, and cap reached; verify generated suggestions are not persisted until accepted and manual task creation still works. Test atomic AI budget reservation under concurrent requests and verify user-scoped usage records can be deleted.
- **End-to-end:** Playwright smoke journey: sign in as test user, create manuscript and journal submission, add reference and run DOI verification, add reviewer comment, request AI task drafts and accept/edit one, create a task manually, mark task done, confirm dashboard submission/task deadlines, sign out; separately verify a second test account cannot read the first account's records. Use isolated test credentials/data and stub external provider calls, never production.
- **Quality gates:** lint, TypeScript type-check, unit/integration tests, and production build in CI. Run E2E on pull requests if stable within the timebox; otherwise run the smoke test before pilot deployment and record the limitation.
- Test accessibility basics in the primary journey (labels, keyboard focus, error messages); manual keyboard walkthrough before pilot.

## Security and privacy requirements

- Enable RLS on all user-owned tables; add and test policies for all operations. Never rely only on hidden UI controls or client-side filtering.
- Keep Supabase service-role key and all secrets in local environment or host secrets; only publish the anon/publishable key with RLS correctly enforced.
- Require authenticated access to workspace routes and API handlers; validate ownership and all inputs server-side; use safe parameterized client methods.
- Use HTTPS in deployment, secure session cookies through the supported SSR integration, and CSRF protections appropriate to the auth pattern.
- Collect only manuscript metadata and content needed for the stated workflow. Make reviewer details optional. Do not store full manuscript files in MVP.
- Before pilot data entry, disclose application host, database/auth provider, data location at provider level, access, retention, backup behavior, deletion path, Crossref DOI requests, and the AI provider/data sent/retention behavior. Obtain informed agreement for AI use and require an explicit action for each comment sent; provide a no-AI manual workflow. Use synthetic data in demos and previews.
- Keep the AI API key exclusively in server/host secrets. Do not send manuscript text, unrelated comments, reviewer names, account details, or citation-library records to the AI provider. Never log prompts, reviewer comments, generated content, or DOI request payloads. Retain aggregate daily usage counters only as long as needed for cost controls; include them in account deletion.
- Establish provider/model, current price, and configured daily/monthly limits before enabling AI in pilot. If the cap cannot be reliably enforced, disable AI and retain manual revision-task entry.
- Support project deletion with child cascade. Provide a documented account/data deletion route; if account deletion is manual for the pilot, clearly disclose the contact and expected process. Define backup retention with the provider before launch.
- Do not place personal manuscript text, credentials, access tokens, or DOI lookup payloads in application logs. Keep analytics off for the pilot unless privacy-reviewed and necessary.
- Limit CORS to same-origin, set secure headers, rate-limit authentication-sensitive/lookup endpoints if exposed, and return generic errors without stack traces or database details.
- Treat provider security, retention, regional hosting, and cost details as deployment verification items; this plan does not assert a compliance certification.

## Deployment and GitHub Actions

1. Create separate development/test and pilot Supabase projects; configure schema through reviewed SQL migrations.
2. Configure Vercel preview and production environments with distinct Supabase URLs/keys and environment secrets. Preview must contain synthetic data only.
3. On pull requests and pushes, GitHub Actions checks out code, configures the pinned Node LTS major using `actions/setup-node`, restores npm cache, runs `npm ci`, lint, type-check, tests, and build. Store no AI or Supabase secrets in CI for routine checks; mock Crossref and AI calls. Protect the main branch with required checks before pilot release.
4. Use Vercel preview deployments for review; production deploy only from the protected main branch after checks pass. Apply database migrations deliberately and back up/verify before any production schema change.
5. Document rollback: revert application deployment and restore the prior compatible migration/app version; do not make unreviewed destructive migrations during the pilot.

Keep the workflow minimal: no matrix, multi-service orchestration, automated production database mutation, or scheduled AI jobs in the MVP.

## One-month roadmap

| Week | Focus | Exit artifact |
|---|---|---|
| 1 | Confirm 3-5 user workflows if possible; settle hosted pilot/data disclosure; initialize Next.js/Supabase, auth, schema/RLS for projects and submissions, shared layout, and CI skeleton. | Authenticated shell; user isolation verified; deployment and AI-provider privacy/cost decisions recorded. |
| 2 | Implement manuscript CRUD, submission tracking, dashboard, due dates, archive, and search. | User can manage manuscript and submission lifecycle; another account is denied. |
| 3 | Implement references and Crossref DOI compare/status with manual fallback; reviewer comments, AI draft-task adapter with opt-in/caps and manual fallback; revision tasks. | DOI match/mismatch/outage flows and reviewed AI suggestions work in tests; no silent writes. |
| 4 | Complete deletion/privacy UI, accessibility polish, integration/E2E coverage, deploy private pilot, fix defects, and run a small walkthrough if feasible. | Deployable MVP with documented data handling, provider limits, and pilot findings or explicit unvalidated status. |

If schedule slips, drop stretch features first, then reduce styling/search refinements and submission-history niceties. Preserve authentication, RLS, one submission record per manuscript, manual references/tasks, Crossref DOI check with clear fallback, user-reviewed AI task drafting with hard cost limits, deletion, and core workflow verification. If safe provider configuration/cost enforcement is not ready, keep the AI UI in manual-only mode and do not enable provider calls; record the limitation rather than bypassing controls.

## Decisions still to confirm before implementation

- Validate the highest-priority researcher workflow and terminology with prospective users.
- Confirm hosted Supabase/Vercel pilot is acceptable for manuscript metadata, and choose region, retention, and account deletion process.
- Decide whether the pilot needs open self-registration or owner-invited accounts only.
- Select and verify the AI provider/model and current official pricing before enabling calls; set safe daily/monthly limits and decide how usage estimates will be maintained.
- Confirm provider data retention and whether the pilot participants consent to selected reviewer comments being sent to the AI provider.
