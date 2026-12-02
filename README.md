# ResearchFlow AI

ResearchFlow AI is a focused publication tracking workspace for an individual researcher. It supports manuscript and journal-submission tracking, citations with optional Crossref DOI checks, reviewer comments, revision tasks, and a dashboard for deadlines and current work. It is scoped as a one-month solo-project MVP, not a reference manager, submission service, collaboration platform, or general-purpose AI writing system.

See the [Codex Evidence Pack index](evidence/README.md) for the recorded project activities, verification results, and limitations.

## Implemented features

- Email/password sign-in and a private, session-protected workspace backed by Supabase Auth and PostgreSQL row-level security (RLS).
- Create, edit, search, archive, restore, and delete manuscripts. Deleting a manuscript cascades to its submission and related records.
- Create and manage journal submissions, their status, version, and key dates.
- Add, edit, search, and delete manuscript-linked citations. DOI values are normalized and duplicates within one manuscript are rejected. A user can explicitly request a Crossref lookup and review metadata before applying it; manual citation entry remains available.
- Record reviewer comments and create, edit, complete, reopen, or delete revision tasks. Manual task entry is available regardless of AI configuration.
- View manuscript, submission, task, and deadline information on the dashboard and Deadlines page. Date-only entries are displayed by their date component; “today” follows the browser's local calendar date.
- Optionally draft revision-task suggestions from one selected reviewer comment through OpenAI or Groq. The user opts in per request and reviews, edits, accepts, or discards each draft. Drafts are not stored until accepted.

PDF retrieval-augmented generation, journal recommendations, automated submission, team collaboration, portable export, automated account deletion, and general AI writing are not implemented. Manuscripts can be deleted in the app, but an account/data deletion request path and backup-retention process must be defined by the deployment owner before real research data is entered. A private pilot still requires deployment and privacy review.

## Requirements and Windows PowerShell setup

Requirements: Node.js 20.9 or newer, npm, and Docker Desktop if you want to run the local Supabase stack.

From the repository root in PowerShell:

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Edit `.env.local` in a local editor. At minimum, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` for a configured Supabase project. Use `http://localhost:3000` for the local app origin. The publishable key is browser-visible; the included RLS policies must be applied. Never put service-role or AI provider keys in a `NEXT_PUBLIC_` variable.

In Supabase Auth, configure the Email provider, the local Site URL, and the callback URL `http://localhost:3000/auth/callback`. If email confirmation is enabled, confirm the address before signing in. `/register` currently allows account registration, and the repository's local `supabase/config.toml` has signup enabled. Use a dedicated test project and synthetic records during development. For a hosted private pilot, provision intended accounts and disable public signups in Supabase Auth.

Without Supabase URL/key configuration, the login and registration pages render, private pages redirect to login, and auth/data actions cannot run. Automated tests use synthetic records and an in-memory PGlite database; they do not need live Supabase credentials.

## Database migrations

Apply the repository migrations in filename order:

1. `supabase/migrations/20261201000000_phase_2_schema.sql` — creates the project, submission, citation, reviewer-comment, revision-task, and AI-usage tables, constraints, indexes, triggers, and owner-scoped RLS policies.
2. `supabase/migrations/20261201120000_phase_4_citations.sql` — enforces case-insensitive DOI uniqueness per manuscript.
3. `supabase/migrations/20261202100000_phase_6_ai_usage_reservations.sql` — adds the server-only AI usage reservation and reconciliation functions and restricts authenticated access to usage-counter writes.

To start and initialize a **local** Supabase stack (Docker Desktop must be running):

```powershell
npx supabase start
npx supabase db reset
```

`db reset` deletes and recreates the local database, then applies all migrations. Use it only for local development data you can discard.

For an intentionally selected development or staging project, review the target before applying anything. After installing the Supabase CLI if needed, link and inspect the pending migrations:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --dry-run --remote
npx supabase db push --remote
```

The final command applies migrations to the linked remote project. Do not use remote reset on data you need to keep. Do not apply migrations to production without reviewing the project, pending changes, and rollback plan. No migration or hosted Supabase change is performed by the commands in this README unless you run them.

## Environment variables

Variable names and blank placeholders are maintained in [.env.example](.env.example). Do not paste secret values into source, evidence, logs, or screenshots; `.env.local` is ignored by Git.

| Variable | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Authenticated app | Supabase project URL. Public configuration. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Authenticated app | Browser-visible publishable/anon key; safe only with correct RLS. |
| `NEXT_PUBLIC_SITE_URL` | Auth callback | App origin used for confirmation redirects; local default is `http://localhost:3000`. |
| `CROSSREF_MAILTO` | Optional DOI lookup | Optional contact value for Crossref identification; server-side only. |
| `AI_ENABLED` | Optional AI drafting | Must be exactly `true` to enable AI; `.env.example` defaults to `false`. |
| `AI_PROVIDER` | Optional AI drafting | `openai` or `groq`. |
| `AI_MODEL` | Optional AI drafting | A model currently supporting the adapter's structured JSON output. Verify availability before enabling. |
| `OPENAI_API_KEY` | OpenAI option | Server-only secret; fill only when using OpenAI. |
| `GROQ_API_KEY` | Groq option | Server-only secret; fill only when using Groq. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional AI usage controls | Server-only key used for protected usage-counter RPCs. Never expose it in browser code. |
| `AI_PRICING_VERIFIED_AT` | Optional AI drafting | Date (`YYYY-MM-DD`) when the selected model's input/output prices were checked; must be no more than 30 days old. |
| `AI_MAX_INPUT_CHARS` | Optional AI drafting | Positive integer, at most 20,000. |
| `AI_MAX_OUTPUT_TOKENS` | Optional AI drafting | Positive integer, at most 10,000. |
| `AI_DAILY_REQUEST_LIMIT` | Optional AI drafting | Positive integer, at most 100 requests per account per day. |
| `AI_MONTHLY_SPEND_LIMIT_USD` | Optional AI drafting | Positive per-account monthly estimated-spend limit in USD. No default amount is selected. |
| `AI_INPUT_PRICE_PER_1M_USD` | Optional AI drafting | Current selected-model input price per million tokens in USD. |
| `AI_OUTPUT_PRICE_PER_1M_USD` | Optional AI drafting | Current selected-model output price per million tokens in USD. |

Keep every AI variable blank or `AI_ENABLED=false` to run with AI disabled. The reviewer-comment workspace and manual task workflow continue to work; an AI request fails closed when configuration is missing, stale, or over its configured usage limit. Crossref lookup is separate and is made only after a user explicitly requests a DOI check.

## Optional AI configuration: Groq or OpenAI

AI is optional. Configure it only after reviewing the selected provider's current terms, retention behavior, model support, pricing, and organizational permission for the specific reviewer comments. The AI action sends only the single comment selected by the user; do not send confidential content unless its use has been approved. No manuscript, other comments, reviewer label, or account details are included in that adapter request.

To enable one provider, set `AI_ENABLED=true`, select `AI_PROVIDER=openai` or `AI_PROVIDER=groq`, provide only the corresponding server-side key, choose `AI_MODEL`, and fill in all numeric limits and current input/output prices. Set `AI_PRICING_VERIFIED_AT` to the date those official rates were checked. OpenAI uses the Responses API with storage disabled. Groq uses Chat Completions with strict JSON Schema output. The runtime currently allows these Groq model identifiers: `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, and `meta-models/muse-spark-open`. This code allowlist does not guarantee that any model remains available to a particular account; check the provider before enabling it. OpenAI model availability is likewise deployment-configured.

The configured monthly amount is a **per-account estimated spend limit**, enforced by atomically reserving the bounded request cost before a provider call and reconciling reported usage when available. It is not a global application or organization budget. Public account registration is currently available, so multiple accounts could each consume their own allowance. Before exposing an AI-enabled deployment, provision only intended pilot accounts, disable public signups in Supabase Auth, and set provider-side organization spend/usage limits. Those deployment controls were not verified as part of this repository work. If reliable controls or acceptable provider terms are unavailable, leave AI disabled and use manual tasks.

Automated AI tests use mocked provider responses; they make no OpenAI or Groq API call and incur no provider charge. For provider setup and data handling, review the official [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data), [OpenAI pricing](https://platform.openai.com/pricing/), [Groq data controls](https://console.groq.com/docs/your-data), [Groq structured outputs](https://console.groq.com/docs/structured-outputs), and [Groq model/pricing information](https://console.groq.com/docs/models) before configuring the integration.

## Run and verify

Start the development server:

```powershell
npm run dev
```

Open `http://localhost:3000`. Stop the server with `Ctrl+C`. To run the compiled production app locally, run `npm run build` and then `npm run start`.

Run the repository checks from the project root:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs Vitest unit and PGlite integration tests with synthetic data and mocked Crossref/AI responses. These checks do not run browser E2E or verify a hosted Supabase session.

## Privacy and verification status

Use synthetic records for demos and tests. The application stores account-linked manuscript metadata, citations, submissions, reviewer comments, tasks, and aggregate AI usage counters in the configured Supabase project. It stores no unaccepted AI drafts or raw prompt/response logs. Review the host, region, access, retention, backups, and account/data deletion procedure before entering real research content. Public DOI lookups are sent to Crossref only after the user requests them.

Dedicated-account browser E2E and live cross-account isolation remain **unverified**. The test evidence records a local signed-out redirect check and synthetic RLS tests, but those are not substitutes for live account/browser verification. The owner-reported dashboard reload after `dashboard integration commit` is recorded separately and was not independently reproduced because Codex's browser bridge was unavailable. See [evidence/04-test.md](evidence/04-test.md) and [evidence/05-review.md](evidence/05-review.md) for details.

## Evidence pack

The [Codex Evidence Pack index](evidence/README.md) links the lifecycle evidence and distinguishes automated verification from owner-reported results and unverified deployment checks.
