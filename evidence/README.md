# Codex Evidence Pack — ResearchFlow AI

This index links the recorded project lifecycle evidence. It distinguishes code/test results produced in the workspace from owner-reported live observations and from checks that remain unverified. The product scope is a one-month solo researcher publication tracker; the [plan](../docs/02-plan.md) keeps user pain points and success targets as hypotheses until validated.

## Evidence files

| File | Recorded activity and outcome |
|---|---|
| [Understand](01-understand.md) | Initial problem framing, requirements, risks, and proposed success measures. No code, interviews, or validation were recorded; the assumptions remain unvalidated. |
| [Plan](02-plan.md) | Proposed architecture, feature scope, privacy/security controls, test strategy, and four-week roadmap. This is a plan, not evidence that every proposal was implemented. |
| [Build](03-build.md) | Build phases 1–8: app shell and authentication; schema/RLS; manuscript CRUD; citations/Crossref; submissions; reviewer comments, manual tasks, and optional AI drafts; deadlines; live dashboard. The file records phase-specific changes, automated results, owner-reported checks, and deferred work. |
| [Test](04-test.md) | Stage 4 checks: 39 tests, lint, type-check, and production build passed; a local signed-out request redirected to `/login`. The dashboard reload after `dashboard integration commit` is owner-reported, including the local date and displayed counts/deadline, with no hydration error reported. Codex's browser bridge was unavailable. Dedicated-account browser E2E and live cross-account isolation remain unverified. |
| [Review](05-review.md) | Stage 5 code/security review of authentication, ownership/RLS, AI controls, and secret/data handling. No confirmed code defect was found. It records the public-registration plus per-account AI spend risk and its outstanding deployment controls. Checks passed: 39 tests, lint, type-check, build, and the documented tracked-file credential-pattern scan. Browser E2E and live cross-account isolation remain unverified. |
| [Document](06-document.md) | Stage 6 documentation work, repository cross-checks, verification outcomes, and remaining limitations. |
| [Ship preparation](07-ship.md) | Stage 7 preparation from commit `source commit (redacted)`: branch/remotes, redacted tracked-file/history privacy findings, 39 tests and quality checks, production build/start smoke test, setup limitations, publication readiness, and pending deployment/browser checks. |

The project-facing setup and use guide is the [README](../README.md). Source lifecycle documents: [Understand](../docs/01-understand.md) and [Plan](../docs/02-plan.md).

## Recorded activities and verification summary

- **Understand and Plan:** repository review and project-scope documents were recorded. No user interviews, researcher validation, success-metric results, or pilot findings are claimed.
- **Build:** the evidence records a Next.js/Supabase workspace, authentication, user-scoped manuscript/submission/citation/comment/task routes, SQL RLS policies, Crossref DOI comparison, optional user-reviewed AI task drafting, deadline views, and dashboard data integration. The database policies and domain behavior were exercised with synthetic PGlite data. AI adapter tests use injected/mock responses; they do not call OpenAI or Groq.
- **Owner-reported observations:** Build evidence records owner reports for live Supabase authentication and CRUD, a Crossref lookup for public DOI `[public DOI redacted]`, submission workflows, Groq task drafting, deadline/calendar views, and dashboard contents. Stage 4 records the owner's post-`dashboard integration commit` reload report: correct local date, 1 active manuscript, 0 under-review submissions, 1 open revision task, and the Example Journal deadline on example date; no hydration error was reported after that reload. These reports were not independently reproduced by Codex.
- **Automated checks:** the latest recorded run in Stage 4/5 passed 7 Vitest files / 39 tests, `npm run lint`, `npm run typecheck`, and `npm run build`. Stage 4 also verified a local signed-out redirect to `/login`. These checks do not verify a hosted Supabase session.
- **Review:** the source review found authentication and RLS boundaries in place and no confirmed code-level owner-data bypass. The separate deployment risk is that open registration plus per-account AI quotas does not bound total provider spend across accounts. Supabase signup restrictions and provider-side organization budgets remain deployment controls, not verified results.
- **Unverified:** dedicated-account browser E2E, live cross-account isolation, hosted auth/RLS settings, deployed migration state, responsive and keyboard/accessibility review, and live provider budget/error behavior remain unverified. The computer-use bridge failure and the owner's distinct reload report are both preserved in [Stage 4 evidence](04-test.md).
- **Ship preparation:** the production app built and started locally from the verified documentation commit; login returned 200 and signed-out home redirected to login. The history scan found no listed common credential/token patterns, but did find personal attribution and owner-specific workflow metadata that should be reviewed before public publication. No remote is configured; hosted deployment and browser checks remain pending.

## Recorded models and capabilities

- **Application AI model reported by the owner:** Groq `openai/gpt-oss-20b` was reported in Build evidence on Dec 1, 2026; the owner reported generating three task drafts, accepting one, and discarding another. This is an owner report, not a live request made by Codex in Stages 4–6.
- **Implemented AI capabilities:** OpenAI Responses API with storage disabled and strict structured task output; Groq Chat Completions with strict JSON Schema output and a code allowlist of model identifiers; server-side input/output bounds, timeout, disabled retries, opt-in, and per-account atomic daily/monthly estimated-spend accounting. Automated tests mock both provider adapters.
- **Codex model identity:** unrecorded in the existing evidence.
- **Codex reasoning effort:** unrecorded in the existing evidence.

This pack does not infer missing assistant metadata from application-provider model names, code, or test results.
