# Stage 6 — Document (2026-12-02)

## Documentation changes

- Reworked the root README into a project overview and practical guide covering implemented and deferred features, Windows PowerShell setup, Supabase migration order, environment configuration, local run/check commands, privacy notes, and AI-disabled/OpenAI/Groq modes.
- Clarified that AI monthly spend limits apply per account, not across the deployment. Recorded the outstanding need to disable public signups in Supabase Auth and set provider-side organization spend/usage limits before exposing an AI-enabled deployment.
- Added `evidence/README.md` as the Codex Evidence Pack index with links and summaries of lifecycle activities, actual automated results, owner-reported observations, recorded application AI model/capabilities, and outstanding checks. Codex model identity and reasoning effort are marked unrecorded because prior evidence does not contain them.
- Preserved the earlier evidence files and their distinctions between automated verification, owner-reported dashboard reload behavior, the unavailable Codex browser bridge, and unverified dedicated-account browser E2E/live cross-account isolation.

## Verification

| Check | Result |
|---|---|
| Relative Markdown links | Passed for `README.md`, `evidence/README.md`, and this evidence file. |
| README environment-variable names | Passed: all names in `.env.example` appear in the README configuration table. |
| README migration filenames/order | Passed: all SQL migration filenames match the repository and appear in sorted application order. |
| README npm commands | Passed: all `npm run` commands match `package.json`; `package-lock.json` exists for `npm ci`. |
| Setup/migration commands | PowerShell and Supabase CLI commands were cross-checked against the existing setup guidance and repository config/migrations. They were not executed in this documentation stage; remote commands could change a linked database. |
| Application tests/build | Not rerun; this stage changed documentation only. Prior Stage 4/5 evidence records 39 tests, lint, type-check, and production build passing. |

## Remaining limitations

- Dedicated-account browser E2E and live cross-account isolation remain unverified. No live Supabase, browser, Crossref, Groq, or OpenAI request was made for this documentation work.
- The owner-reported dashboard reload is not an independent Codex browser verification; the Codex browser bridge was unavailable as recorded in Stage 4 evidence.
- Hosted signup restrictions and provider-level spend controls remain unverified deployment items. Codex model identity and reasoning effort remain unrecorded in the available project evidence.

No secrets or confidential research content were accessed. No API calls, commit, push, deployment, or Ship-stage work occurred.
