# ResearchFlow AI

A focused publication tracking workspace for an individual researcher. Build Phase 6 adds reviewer feedback, revision tasks, and user-reviewed AI task drafts.

## Run locally

Requirements: Node.js 20.9 or newer, npm, and (for a local Supabase stack) Docker Desktop.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key. Set `NEXT_PUBLIC_SITE_URL` to the app origin (`http://localhost:3000` locally). AI remains disabled unless the server-only variables are explicitly configured after checking current prices and provider data controls.
3. Start the Next.js app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

Without Supabase credentials, the login and registration screens render, but auth actions show a setup message and private routes redirect to login. Restart the dev server after changing values. For production, provide `NEXT_PUBLIC_` values in the environment used to build the app because Next.js inlines these public variables into client bundles. Never commit `.env.local` or service-role credentials. The browser-visible publishable key is safe to expose only with the included RLS policies applied. The optional server-side `SUPABASE_SERVICE_ROLE_KEY` is used only by protected Phase 6 usage-counter RPCs; the browser never receives it, and those RPCs are not executable by authenticated PostgREST clients.

## Supabase project setup

1. Create a development/test Supabase project. Before using real manuscript or reviewer content, decide whether Supabase hosting, region, access, retention, and deletion behavior are acceptable for that data.
2. In the project API settings, copy the Project URL and publishable key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Set `NEXT_PUBLIC_SITE_URL` to the same origin used to open the app.
3. Enable Email provider authentication. Set the Site URL to the app URL and add `http://localhost:3000/auth/callback` to the redirect URL allowlist for local email confirmation. Configure the equivalent deployed HTTPS callback before deployment.
4. Restart `npm run dev` after changing environment variables. Use `/register` to create an account; if email confirmation is enabled, confirm through the provider email before signing in.

`.env.example` contains placeholders only. Do not put real credentials in source, screenshots, logs, or examples. `SUPABASE_SERVICE_ROLE_KEY` is intentionally not needed by the application and must never be exposed in the browser. The database client uses each request's Supabase session so Postgres RLS remains the final user-data boundary.

Crossref DOI lookup is public and requires no API key. Optionally set the server-only `CROSSREF_MAILTO` value in `.env.local` to identify requests to Crossref's polite pool; never prefix it with `NEXT_PUBLIC_`. Lookups run only when a signed-in user requests them. DOI metadata appears as a suggestion and is copied into the citation form only after the user chooses **Use Crossref metadata**. Saving citation metadata remains a separate action. Manual entry and editing work when Crossref cannot find a DOI or is unavailable.

## Database migrations

The migration in `supabase/migrations/` creates the planned MVP tables and constraints, indexes, update timestamps, and owner-scoped policies. Auth identities remain in Supabase-managed `auth.users`; manuscript content is separate and cascades when its owning user or parent record is deleted.

Phase 6 adds `20261202100000_phase_6_ai_usage_reservations.sql`; apply all migrations in order before using reviewer comments and tasks. The AI usage RPCs reserve daily request capacity and monthly estimated spend atomically for the signed-in user. They store aggregate token and cost counters only. Do not apply migrations to a hosted project without reviewing the target and pending migration list first.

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

## Live dashboard

After signing in, the Dashboard loads records through the authenticated session and existing Supabase row-level security. Active manuscripts exclude archived records; **Under review submissions** counts submissions whose status is `under_review`; **Open revision tasks** counts tasks whose status is `open`. The recent manuscript table links to each manuscript, and **Coming up** shows up to three deadlines due today or later, excluding overdue and completed entries. Submission and revision-task deadline links open their matching records. Loading, no-record, and request-error states are shown in the dashboard.

For manual live verification, use a dedicated test account and synthetic records. Create active and archived manuscripts, submissions in Under review and other statuses, plus open and completed tasks; confirm each dashboard count follows the labels and does not include archived/completed records. Update a manuscript and confirm recent-manuscript ordering and its link. Add deadline dates in the past, today, and the future across expected decisions, revision deadlines, and tasks; confirm Coming up excludes past and completed dates, includes today/future dates in order, and each link opens its matching submission/task. Repeat with an empty account and a second account to check empty states and user scoping. Sign out or temporarily use an unconfigured test environment to inspect the request-error state. Automated tests use synthetic data and do not verify hosted Supabase or browser navigation.

## Manuscript management

After signing in, open **Manuscripts** to create, view, edit, archive/restore, or delete your records. Search matches manuscript titles; status, archive visibility, sort field, and sort direction are available above the list. The dashboard's **New manuscript** button opens the creation form. The API uses the current Supabase session and filters operations by the verified user; the database RLS policies remain enabled. Archive sets `archived_at` and preserves the manuscript's workflow status. Delete asks for confirmation and cascades to linked submissions and their dependent records.

For manual live CRUD verification, use a dedicated test account and synthetic titles/details in a development or test Supabase project. Create a manuscript, confirm it appears in the list and dashboard navigation, open it, edit and save the title/description/status, search and filter it, archive it and check the Archived list, restore it, then delete it after the confirmation prompt and confirm it no longer appears. To check user scoping, sign in as a second test account and confirm the first account's synthetic record is not listed and its detail URL returns not found. Do not use confidential manuscript content for this check.

## Citation management and DOI checks

Open **Citations** to add, search, filter by manuscript, edit, or delete citation records. Each citation belongs to one manuscript and stores title, authors, publication year, journal, volume, issue, pages, DOI, and URL. DOI values are normalized and duplicates are rejected within a manuscript. Use **Check DOI with Crossref** to retrieve public deposited metadata. The result reports Not checked, Matched, Mismatch, Not found, or Unavailable; it describes correspondence with the Crossref record, not scholarly correctness. Use **Use Crossref metadata** to copy the suggested fields into the form, review them, then save. If the lookup is unavailable, continue with manual entry.

For manual live verification, apply the `20261201120000_phase_4_citations.sql` migration to a dedicated development/test Supabase project, sign in, and create a synthetic manuscript if needed. Add one citation with the bibliographic fields and a DOI; confirm it appears under the selected manuscript, then edit, search/filter, and delete it. Try adding the same DOI again to that manuscript, including as a DOI URL or with different letter casing, and confirm it is rejected. For Crossref, check a known public DOI and inspect the returned status and fields; select **Use Crossref metadata**, review the populated form, and save only after confirming. Also try an invalid or unavailable DOI and confirm the record remains manually editable. Do not use confidential manuscript text or credentials for these checks. Live Supabase and Crossref verification should be recorded separately from automated test results.

## Journal submission tracking

Open **Submissions** to create, edit, list, search, filter, sort, or delete journal submission records. Each attempt belongs to one manuscript and records journal name, manuscript version, status, submission date, expected decision date, decision date, and revision deadline. The status workflow shows Planned → Submitted → Under review → Revision requested, followed by Accepted, Rejected, or Withdrawn as terminal outcomes. Dates are optional and checked for valid calendar values and chronological order. Deleting a submission cascades to its reviewer comments and revision tasks after confirmation. Requests use the signed-in Supabase session and the existing row-level security policy; no service-role client is used.

For manual live verification, use a dedicated development/test Supabase project and a synthetic manuscript. Open **Submissions**, create a Planned record with journal, version, and dates; confirm it is linked to the selected manuscript and appears in the list and workflow. Edit its status through Submitted, Under review, Revision requested, then Accepted (or test Rejected and Withdrawn on separate records). Edit journal/version/dates, check search by journal and version, filter by manuscript and status, and sort by journal, status, and each date. Try a malformed date and dates out of chronological order and confirm the form shows a validation error. Delete a test submission after confirming the prompt. If verifying isolation, sign in as a second test account and confirm the first user's records are not listed or editable. Use only synthetic records and record live outcomes separately; automated tests do not verify a hosted Supabase session.

## Deadline management

Open **Deadlines** to see expected journal decisions, submission revision deadlines, and revision-task due dates from the signed-in user's records. Choose **List** for Overdue, Due today, Upcoming, and Completed groups, or **Calendar** for a month view. Filter by manuscript, deadline type, or deadline status; each row/event links to its submission or revision-task workspace. Date fields are stored as date-only calendar values encoded at UTC noon and displayed by their date component; “today” and calendar navigation use the browser's local calendar date, so records do not shift to a neighboring day across time zones. Completed tasks and submissions in terminal status are shown under Completed; archived manuscript deadlines are also completed.

For manual verification, use a dedicated test account and synthetic manuscript/submission/task records. Create an expected-decision date, revision deadline, and task due date for yesterday, today, and tomorrow in local calendar dates; confirm they land in Overdue, Due today, and Upcoming and appear on the matching calendar days. Mark a task complete and confirm Completed; set a submission to Accepted/Rejected/Withdrawn and verify its dates are completed. Check each filter and each link, then repeat with a second test account to confirm records do not cross accounts. Change the browser time zone and confirm stored date-only values remain on the same calendar date while “today” follows the local date. Automated tests cover classification boundaries and date-key handling; this checklist is required for hosted Supabase, browser, responsive, and timezone verification.

## Reviewer comments and revision tasks

Open **AI Reviewer Assistant** to save, edit, and delete reviewer comments linked to a submission. Add manual revision tasks at any time, set or change deadlines, mark tasks complete or reopen them, and delete them. Deleting a comment detaches it from linked tasks without deleting task text. Data is scoped to the signed-in user through Supabase RLS.

AI drafting is a separate, explicit action from one selected comment. The interface explains the configured provider's data handling and requires a per-request opt-in. The request sends only that comment; it includes no manuscript, other comments, reviewer label, or account details. With OpenAI, the Responses API request disables storage, and OpenAI says API content is not used for model training by default; abuse-monitoring logs may retain content for up to 30 days, with exceptions described in its [data controls documentation](https://developers.openai.com/api/docs/guides/your-data). With Groq, inference content is not retained by default, but may be temporarily logged for reliability or abuse investigation for up to 30 days (or longer if legally required); usage metadata that excludes inputs and outputs is retained. Review [Groq data controls](https://console.groq.com/docs/your-data) and your organization's current settings and terms before sending confidential feedback. AI drafts stay in the browser until you edit and explicitly accept each task; unaccepted drafts and prompts are not persisted by ResearchFlow. Accepted AI tasks are stored like manual tasks and clearly retain their source label.

The feature fails closed unless `AI_ENABLED=true`, `AI_PROVIDER` is `openai` or `groq`, the selected provider's server-side key (`OPENAI_API_KEY` or `GROQ_API_KEY`), service-role key, and chosen model are supplied, current input/output prices are recorded, and pricing was verified within the last 30 days. Set `AI_MODEL` to a model currently supporting strict JSON Schema output. Groq's official [Structured Outputs documentation](https://console.groq.com/docs/structured-outputs) currently lists `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, and `meta-models/muse-spark-open` among models supporting strict mode; the runtime only permits this documented set for Groq. Verify availability before configuring it. Groq's [rate-limit documentation](https://console.groq.com/docs/rate-limits) provides separate Free and Developer plan views, lists limits per model, states limits apply at organization level, and directs users to their console for exact account limits. Its model-specific table lists 30 requests/minute, 1,000 requests/day, 8,000 tokens/minute, and 200,000 tokens/day for GPT-OSS 20B and 120B in the Free plan view. These are provider rate limits, separate from ResearchFlow's per-user daily request/monthly estimated spend caps; confirm the current limits shown for your own Groq organization before use. Groq's [model pages](https://console.groq.com/docs/models) provide current model pricing; use the selected model's listed rates in `AI_INPUT_PRICE_PER_1M_USD` and `AI_OUTPUT_PRICE_PER_1M_USD` (do not assume free-tier availability means an account is unlimited or that paid-plan rates will remain unchanged). Record the check date in `AI_PRICING_VERIFIED_AT`. Set `AI_MAX_INPUT_CHARS`, `AI_MAX_OUTPUT_TOKENS`, `AI_DAILY_REQUEST_LIMIT`, and `AI_MONTHLY_SPEND_LIMIT_USD` to positive limits. The server reserves the bounded maximum cost before the call, blocks when daily/monthly limits are reached, reconciles provider-reported usage when available, uses a timeout, and does not retry automatically. The counter RPCs accept calls only from the server's service-role client; authenticated users cannot edit their own counters or increase limits through the API. If setup is missing, stale, unavailable, or over limit, add tasks manually. Never expose either provider key or `SUPABASE_SERVICE_ROLE_KEY` to browser code. Do not configure or invoke AI for confidential material until your provider and organizational privacy review permits it.

Automated AI tests use injected mocked OpenAI and Groq SDK responses and synthetic comments; they do not contact either provider or incur API charges. Before any live use, apply migrations to a dedicated test project, configure a deliberately small budget, and verify an opt-in request, accepted/discarded drafts, over-limit fallback, provider outage fallback, and per-user isolation. No live AI or hosted Supabase scenario is represented as verified by these automated checks.

For a manual synthetic-data walkthrough, create a comment on a test submission, edit it, request and discard one AI draft, then request another, edit and accept one task, and confirm it appears only after acceptance. Add a separate task manually; edit its deadline, mark it done, reopen it, then delete it. Delete a comment and confirm saved tasks remain with their comment association cleared. With a temporary test budget, exercise daily/monthly limit responses and an unavailable provider; both should leave manual entry usable. Repeat records under a second test user and confirm they are not visible across accounts. Do not put API keys in browser variables, source, screenshots, or logs.

## Application structure

- `src/app/` contains App Router pages, authenticated manuscript, citation, submission, reviewer-comment, revision-task, and AI draft API routes, auth actions, callback handling, and global styles.
- `src/components/` contains shared workspace, auth, manuscript, citation, submission, and reviewer-assistant UI.
- `src/lib/supabase/` contains browser/server clients, public config, and server-side identity checks.
- `src/lib/schemas/` contains Zod validation. `src/lib/crossref/` and `src/lib/ai/` contain server-only external-service adapters.
- `supabase/migrations/` contains versioned SQL; `tests/` covers schema/RLS, auth, manuscript, citation, Crossref, submission, and mocked reviewer-assistant behavior.
