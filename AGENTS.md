# ResearchFlow AI development guidelines

## Project scope

- Build for the project described in `docs/01-understand.md`: a focused research-publication tracking workspace for an individual researcher.
- Keep the one-month solo-project constraint visible when proposing or implementing work.
- Do not expand the MVP into a reference manager, journal submission service, collaborative platform, or AI writing/review system without an explicit scope decision.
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

The project is currently in the Understand stage. Do not treat planning documents as authorization to implement application code; proceed to implementation only when the project owner advances the lifecycle and defines the selected stack and MVP decisions.
