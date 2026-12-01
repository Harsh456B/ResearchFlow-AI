# ResearchFlow AI development guidelines

## Project scope

- Build for the project described in `docs/01-understand.md`: a focused research-publication tracking workspace for an individual researcher.
- Keep the one-month solo-project constraint visible when proposing or implementing work.
- Do not expand the MVP into a reference manager, journal submission service, collaborative platform, or broad AI writing/review system without an explicit scope decision. The planned reviewer-comment-to-revision-task assistant is an approved, bounded core feature.
- Treat user research and proposed success measures as unvalidated until evidence is recorded.

## Working practices

- Read the relevant lifecycle document before making project changes and keep implementation aligned with it.
- Prefer the smallest understandable solution and established dependencies. Explain material tradeoffs in project documentation.
- Keep secrets and real confidential manuscript content out of source control, examples, logs, and screenshots.
- Minimize collected data. Make storage, access, and deletion behavior clear when those features are designed.
- Preserve user control over reference records, reviewer feedback, and manuscript status. Do not present generated or imported content as verified without validation.
- Make interface changes accessible: semantic structure, labels, keyboard use, and readable contrast.
- Update setup and usage documentation when project behavior or configuration changes.

## Evidence and claims

- Record actual work in the relevant `evidence/` document, including what was inspected or changed, what was verified, and what remains unverified.
- Never invent Codex model identity, reasoning effort, tool usage, test results, interviews, user feedback, or success metrics.
- Distinguish proposed targets and assumptions from observed results.

## Current lifecycle boundary

The project is currently in the Build stage. Follow `docs/02-plan.md` and the active build phase; implement only the phase explicitly authorized by the project owner. The approved AI scope is limited to user-reviewed revision-task drafts from selected reviewer comments, with a manual fallback and the privacy/cost controls in `docs/02-plan.md`. Do not imply integrations are functional until they are implemented and verified. Keep PDF-based RAG and journal recommendations as stretch goals.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
