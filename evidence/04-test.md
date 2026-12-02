# Stage 4 — Test (2026-12-02)

## Scope and setup

- Read `AGENTS.md`, `docs/02-plan.md`, `evidence/03-build.md`, and the Stage 4 testing plan. Testing was limited to the planned local automated checks and synthetic-data workflow; no Review-stage work was started.
- The working tree was at commit `dashboard integration commit` (`feat: integrate live dashboard with research workspace data`) before this evidence file was added. `next-env.d.ts` showed as modified at initial inspection; after `npm run build`, it no longer appeared modified. No manual edit was made to it.
- A local `.env.local` file exists, but its contents and credentials were not read. No dedicated test-account credentials or second account were provided in this run. No hosted Supabase account was accessed, and no account or records were created remotely.
- No paid AI calls were made. The existing adapter tests use mocked AI responses; tests and local HTTP checks used synthetic/local data only.

## Automated checks

| Command | Result |
|---|---|
| `npm test` | Passed: 7 test files, 39 tests. This includes synthetic deadline/dashboard coverage and mocked AI adapter tests. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed with Next.js 16.4.6. The production build emitted the dashboard, deadline, manuscript, citation, submission, reviewer-assistant, and API routes. |

## Local signed-out access check

- Started the production app with `npm run start` and made an unauthenticated request to `/manuscripts` using Node's `fetch` with redirects disabled.
- Command: `node -e "fetch('http://localhost:3000/manuscripts',{redirect:'manual'}).then(r=>console.log(JSON.stringify({status:r.status,location:r.headers.get('location')}))).catch(e=>{console.error(e.message);process.exit(1)})"`
- Result: HTTP `307`, `Location: /login`. This verifies the local signed-out route redirect. It does not exercise a hosted Supabase session.
- An initial PowerShell `Invoke-WebRequest` attempt failed inside PowerShell with a `NullReferenceException`; the equivalent Node HTTP check above succeeded.

## Browser workflow and owner-reported reload

The requested main workflow could not be independently exercised in a browser. The computer-use bridge returned `Computer Use native pipe is unavailable: failed to connect native pipe: The system cannot find the file specified. (os error 2)` on initialization, so I could not sign in or interact with the UI. No test account was available to me, and I did not inspect local credential contents or attempt authentication by other means.

The prior build evidence records the owner-reported dashboard result: 1 active manuscript, 0 under-review submissions, and 1 open revision task; “Synthetic Manuscript Example” in Recent manuscripts; the Example Journal revision deadline (example date) as Next deadline and in Coming up; and the completed revision task absent from Coming up. The owner now reports that after commit `dashboard integration commit`, a dashboard reload showed the correct local date, 1 active manuscript, 0 under-review submissions, 1 open revision task, and the Example Journal deadline on example date; no hydration error was reported after the reload. This is owner-reported and was not independently reproduced by Codex.

Codex's browser bridge separately remained unavailable: initialization returned `Computer Use native pipe is unavailable: failed to connect native pipe: The system cannot find the file specified. (os error 2)`. As a result, the dedicated-account end-to-end browser workflow and live cross-account isolation remain unverified. The bridge failure does not negate the owner's reported reload result.

| Requested scenario | Result |
|---|---|
| Sign in with dedicated test account | Not run: no account credentials available and browser bridge unavailable. |
| Create a manuscript | Not run in browser. |
| Add a citation | Not run in browser; no Crossref request made. |
| Track a submission | Not run in browser. |
| Add reviewer comment and revision task | Not run in browser. Existing automated tests cover mocked AI adapter behavior and synthetic task/database scenarios, but do not execute this end-to-end browser flow. |
| Check deadline and dashboard views | Codex did not run these in the browser during this stage. The owner's post-commit reload report is recorded above; local automated tests do not independently validate the live views. |
| Signed-out access redirects to login | Verified locally: `/manuscripts` returned 307 to `/login`. |
| Second account cannot access first account’s records | Not run: no second test account or authenticated browser session available. Automated RLS tests use synthetic database users but do not replace the requested hosted account check. |

## Defects and remaining checks

- No application defect was identified by the automated checks or local signed-out redirect check.
- Dedicated-account browser E2E coverage, live Supabase authentication/RLS, cross-account access denial, citation/submission/comment/task creation in the UI, and responsive/keyboard/accessibility walkthrough remain unverified. The dashboard reload and lack of a reported hydration error after `dashboard integration commit` are owner-reported; Codex could not independently confirm them through its unavailable browser bridge.
- No credentials or confidential manuscript content were exposed; no paid API call, commit, push, or Review-stage work occurred.
