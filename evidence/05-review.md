# Stage 5 — Review (2026-12-02)

## Scope

- Read `AGENTS.md`, `docs/02-plan.md`, `evidence/03-build.md`, and `evidence/04-test.md` before reviewing.
- Inspected the Next.js proxy and server/browser Supabase clients, authentication actions and callback, workspace and manuscript pages, API route handlers, validation schemas, Crossref and AI adapters, migrations, and the synthetic unit/integration tests.
- Did not read `.env.local`, access hosted Supabase, send reviewer content to an AI provider, make paid API calls, or use confidential research data. The review remained within Stage 5; the Document stage was not started.

## Findings

### Deployment risk: public registration plus per-account AI budgets

The `/register` page and `signUp` server action allow anyone who can reach the app to create an account; there is no app-side invitation or allowlist check. AI request and spend ceilings are enforced per authenticated user, so separate accounts can each consume their own allowance if AI is enabled. This makes the per-user monthly spend limit insufficient as a total deployment spend ceiling on an internet-accessible pilot.

**Disposition:** No code change was made. A registration UI gate alone would not close the risk because Supabase Auth's public signup endpoint can be called directly using the browser-visible publishable key. Before exposing an AI-enabled deployment, disable public signups in the Supabase Auth project after provisioning pilot accounts, and set provider-side organization spend/usage limits. Those hosted settings and actual limits were unavailable for verification in this review. This is a deployment condition, not a demonstrated cross-user data access path.

## Controls inspected and defensive verification

- **Authentication:** the Next.js proxy checks signed claims on private workspace and API paths. Route handlers independently require claims and use request-scoped Supabase clients. Manuscript detail also scopes lookup by the claimed user ID. Unauthenticated local `/manuscripts` redirect behavior was already verified in Stage 4; no hosted session was used here.
- **Ownership and RLS:** migrations enable RLS on `projects`, `submissions`, `references`, `reviewer_comments`, `revision_tasks`, and `ai_usage_daily`. Policies scope parent rows to `auth.uid()` and child rows through the owning project/submission; task policy also requires a linked comment to belong to the same submission. API reads and writes use the session client and where appropriate add owner filters. Synthetic PGlite integration tests exercise cross-user visibility, spoofed owner inserts, parent/child ownership, and denial of authenticated usage-counter mutation. No code-level ownership bypass was confirmed.
- **AI opt-in and quotas:** the route requires authentication and `{ optedIn: true }`, loads the selected comment through the user-scoped client, bounds comment length, reserves daily request and monthly estimated spend capacity through a service-role-only RPC before calling the provider, and settles or releases the reservation. The provider adapters are server-only, request only the selected comment, cap output, set timeouts, disable retries, and validate structured output. AI calls were mocked in tests; no external provider was contacted.
- **Secret and research-data exposure:** the service-role client is isolated in a `server-only` module and no `NEXT_PUBLIC_` service/provider secret was found in source. `.gitignore` excludes `.env.*` except `.env.example`, and the tracked file list includes `.env.example` but not `.env.local`. A tracked-file pattern scan for common OpenAI/Groq key and JWT prefixes returned no matching paths. The scan covered those patterns only; no credential values were printed or inspected. Inspected handlers return generic errors and do not log comment bodies or provider responses.

## Fixes

- No confirmed code defect requiring an in-scope source fix was found, so no application code or migration was changed. The public-registration/aggregate-spend risk requires deployment-level signup and provider budget controls as described above.
- Added this review record only. Existing Stage 4 statements remain unchanged: the owner-reported dashboard reload is not independently reproduced; Codex's browser bridge was unavailable; dedicated-account browser E2E and live cross-account isolation remain unverified.

## Checks run

| Command | Result |
|---|---|
| `npm test` | Passed: 7 files, 39 tests. Synthetic database ownership and AI usage tests passed; provider responses were mocked. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed with Next.js 16.4.6; authenticated workspace, API, AI drafting, and dashboard routes compiled. |
| Tracked credential-pattern scan | No matching tracked paths for the scanned OpenAI/Groq key and JWT prefixes. No credential contents were printed. |

## Remaining limitations

- Browser E2E and live cross-account isolation remain unverified as recorded in `evidence/04-test.md`. Synthetic PGlite RLS coverage is not a substitute for a deployed Supabase/account check.
- Hosted Supabase auth configuration, migration state, RLS behavior, account signup settings, provider-level budgets, and deployed secret configuration were not inspected. The owner-reported dashboard reload remains owner-reported.
- No live OpenAI/Groq request, provider failure or outage, real budget exhaustion, hosted authentication, accessibility walkthrough, or responsive browser review was performed.
- No production readiness, privacy/regulatory compliance, or model/provider availability claim is made by this code review.

No credentials or confidential research content were accessed. No paid API calls, commit, push, or Document-stage work occurred.
