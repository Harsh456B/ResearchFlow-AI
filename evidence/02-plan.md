# Evidence: Plan stage

**Project:** ResearchFlow AI - Intelligent Research Management Assistant
**Developer:** Harsh Bhogal
**Stage:** Plan
**Date:** 2026-11-30 (workspace date)

## Codex activity recorded

- Read `AGENTS.md` and `docs/01-understand.md` before drafting the plan. The repository was clean at the start of this stage.
- Consulted official Next.js documentation for App Router and Route Handlers, Supabase's Next.js quickstart, GitHub Actions' Node.js workflow guide, and Crossref's REST API documentation to inform proposed technology and integration choices.
- In this refinement, reviewed `AGENTS.md`, `docs/01-understand.md`, `docs/02-plan.md`, and this evidence file; consulted official OpenAI documentation for the Responses API, Structured Outputs, and API pricing.
- Created and refined `docs/02-plan.md` covering a proposed architecture, stack, pages, backend modules, relational schema, API routes, planned core AI and DOI integrations, folder structure, test strategy, privacy/security, deployment/CI, and a four-week roadmap.
- Refined the plan and Understand requirements to make user-reviewed AI revision-task drafting and Crossref DOI metadata checking core features, add submission tracking and related schema/routes/tests/privacy/cost controls, and keep PDF-based RAG and journal recommendations as stretch goals.
- Updated `AGENTS.md` to identify Plan as the current lifecycle stage and retain the no-application-code boundary.
- No application code, dependency manifests, database migrations, CI workflows, tests, deployment configuration, or user research were created or run.

## Outcomes and limits

The architecture and technology selections are proposals for a one-month individual-researcher MVP, not implemented or tested decisions. User pain points remain hypotheses. Supabase/Vercel processing, region, terms, cost, retention, and deletion behavior have not been verified for this project. OpenAI is the proposed AI provider and the Responses API with Structured Outputs is the planned integration shape; no model has been selected, configured, or used. Current model pricing and project budget must be checked before enabling calls. Crossref DOI checking is a core planned integration, not an implemented or tested feature. No user interviews, pilot, or deployment occurred during this activity.

## References consulted

- [Next.js App Router](https://nextjs.org/docs/app)
- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [Supabase Next.js quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- [GitHub Actions Node.js guide](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs)
- [Crossref REST API](https://www.production.crossref.org/documentation/retrieve-metadata/rest-api/)
- [OpenAI text generation / Responses API](https://developers.openai.com/api/docs/guides/text)
- [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)
- [OpenAI API pricing](https://platform.openai.com/pricing/)

## Open items

- Validate workflow priority and terminology with prospective researchers.
- Verify hosting/database privacy, geographic, retention, deletion, and cost details before any real manuscript metadata is entered.
- Confirm pilot account model and test DOI lookup behavior in implementation.
- Verify OpenAI model availability, current pricing, data handling, and project spend cap before enabling the AI feature; no model use or test results are claimed here.
