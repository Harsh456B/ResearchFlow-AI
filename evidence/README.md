# Codex Evidence Pack — ResearchFlow AI

This index links the recorded project lifecycle evidence. It distinguishes workspace verification from owner-reported observations and checks that remain unverified. The project is a one-month solo researcher publication tracker. The [plan](../docs/02-plan.md) records user pain points and success targets as hypotheses pending validation.

## Evidence files

| File | Recorded activity and outcome |
|---|---|
| [Understand](01-understand.md) | Initial problem framing, requirements, risks, and proposed success measures. User interviews and researcher validation remain unrecorded. |
| [Plan](02-plan.md) | Proposed architecture, feature scope, privacy and security controls, test strategy, and four-week roadmap. |
| [Build](03-build.md) | Eight build phases covering the app shell, authentication, schema and RLS, manuscript and citation management, Crossref DOI checks, submissions, reviewer comments, manual tasks, optional AI drafts, deadlines, and the live dashboard. Includes automated results, owner-reported checks, and deferred work. |
| [Test](04-test.md) | 39 tests, lint, typecheck, and production build passed. A local signed-out request redirected to `/login`. The owner reported a successful dashboard reload with the expected date, counts, and deadline. Codex’s browser bridge was unavailable. Dedicated-account browser E2E and live cross-account isolation remain unverified. |
| [Review](05-review.md) | Reviewed authentication, ownership and RLS, AI controls, and secret and data handling. The review found no confirmed code defect and recorded the provider spending risk associated with public signup and per-account AI quotas. |
| [Document](06-document.md) | Updated the setup guide and Evidence Pack, verified documentation against the repository, and recorded remaining limitations. |
| [Ship](07-ship.md) | Verified the local production build and startup, scanned the release copy for sensitive content, and published the [v0.1.0 runnable pre-release](https://github.com/Harsh456B/ResearchFlow-AI/releases/tag/v0.1.0) with source archives and setup instructions. |
| [Automate](08-automate.md) | Added GitHub Actions CI. The [first run](https://github.com/Harsh456B/ResearchFlow-AI/actions/runs/46845540182) passed in 50 seconds on `main` at commit `571c399`. |

The [project README](../README.md) provides setup and usage instructions. See the [Understand brief](../docs/01-understand.md) and [implementation plan](../docs/02-plan.md) for the original project scope.

## Recorded activities and verification summary

- **Understand and Plan** — Repository review and project-scope documents are recorded. User interviews, researcher validation, success-metric results, and pilot findings remain unrecorded.
- **Build** — The application uses Next.js and Supabase for authentication, user-scoped manuscript, submission, citation, comment, and task routes, and SQL row-level security. It includes Crossref DOI comparison, optional user-reviewed AI task drafting, deadline views, and a live dashboard. Database policies and domain behavior were tested with synthetic PGlite data. Automated AI tests use mocked provider responses.
- **Owner-reported observations** — The Build evidence records live Supabase authentication and CRUD, a Crossref lookup for `[public DOI redacted]`, submission workflows, Groq drafting, deadline views, and dashboard contents. After the dashboard hydration fix, the owner reported the correct local date, 1 active manuscript, 0 under-review submissions, 1 open revision task, and the Example Journal deadline on an example date. No hydration error was reported after the reload. Codex did not independently reproduce these observations.
- **Automated checks** — The local suite passed 39 tests across 7 Vitest files. Lint, typecheck, and production build also passed. Stage 4 verified a local signed-out redirect to `/login`.
- **Review** — The source review found authentication and RLS boundaries in place and identified no confirmed ownership bypass. Open registration and per-account AI quotas leave total provider spending across accounts unbounded by the application. Hosted signup restrictions and provider-side organization budgets remain unverified.
- **Ship** — The local production server returned HTTP 200 for `/login` and redirected signed-out home requests to `/login`. The publication copy was scanned for the documented credential and token patterns and had personal identifiers redacted before it was pushed to the public repository. The runnable pre-release is tagged at commit `1bf566b`. Download a source archive and follow the [release README](https://github.com/Harsh456B/ResearchFlow-AI/blob/v0.1.0/README.md) to run it locally.
- **Automate** — The CI workflow runs on pushes to `main`, pull requests targeting `main`, and manual dispatch. It uses Ubuntu and Node.js 24 to run `npm ci`, tests, lint, production build, and typecheck. [CI run #1](https://github.com/Harsh456B/ResearchFlow-AI/actions/runs/46845540182) completed successfully.
- **Unverified** — Dedicated-account browser E2E, live cross-account isolation, hosted auth and RLS settings, deployed migration state, responsive and keyboard accessibility review, and live provider budget and error behavior remain unverified. [Stage 4 evidence](04-test.md) records the browser bridge failure separately from the owner’s dashboard reload report.

## Recorded models and capabilities

- **Application AI model reported by the owner** — Groq `openai/gpt-oss-20b`. The owner reported generating three task drafts, accepting one, and discarding another on December 1, 2026.
- **Implemented AI capabilities** — OpenAI Responses API with storage disabled and strict structured task output. Groq Chat Completions with strict JSON Schema output and a server-side model allowlist. Both providers use explicit opt-in, input and output bounds, timeouts, disabled retries, and per-account atomic daily and monthly estimated-spend accounting. Automated tests mock both provider adapters.
- **Codex model identity** — Unrecorded in the existing evidence.
- **Codex reasoning effort** — Unrecorded in the existing evidence.

Application-provider model names describe ResearchFlow AI’s runtime integration. Codex assistant metadata is recorded separately when available.
