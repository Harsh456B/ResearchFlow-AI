# Stage 7 — Ship preparation (2026-12-02)

## Release candidate and repository state

- Read `AGENTS.md`, `README.md`, and the Codex Evidence Pack index before release preparation.
- Verified commit: `source commit (redacted)` (`docs: finalize setup guide and Codex evidence pack`). The initial worktree was clean.
- Current branch: `main`. No Git remotes are configured. The review covered 103 tracked files at HEAD and 13 commits reachable from local refs.
- Built the production application from that commit and started it locally with `npm run start`. `/login` returned HTTP 200 and an unauthenticated request to `/` returned HTTP 307 with `Location: /login`. The built app is runnable locally; no release archive, tag, publication, or deployment was created.

## Tracked-file and history privacy review

Scans covered tracked files and the reachable Git history. Values are intentionally redacted here.

- **Credentials and tokens:** no matches for the scanned common OpenAI/Groq/GitHub/AWS key prefixes, private-key blocks, or JWT-shaped secrets across reachable history. A separate scan found no verification/confirmation/access/refresh token assignment patterns. The only sensitive-looking tracked path is `.env.example`, containing blank secret placeholders and non-secret local/default settings. `.env.local` is not tracked and was not read. Pattern scans cannot rule out unknown credential formats.
- **Personal identifiers:** project/developer name appears in `docs/01-understand.md`, `docs/02-plan.md`, `evidence/01-understand.md`, and `evidence/02-plan.md` (value redacted). Git commit metadata contains one unique personal-looking author email identity (value redacted). These identifiers may be intentional attribution, but would be visible if the repository history is published. History was not rewritten.
- **Email-like test data:** email-shaped inputs occur in `tests/unit/auth-validation.test.ts` as static sign-in/registration validation fixtures; several use non-reserved domains. Values are redacted and were not used for authentication. Their status as synthetic examples could not be independently established, so review them before making the repository public.
- **Research/workflow content:** no tracked manuscript, PDF, or Word-document files were found. Build and test evidence does contain owner-reported workflow metadata (specific record, publication, deadline, task, and public DOI values; all redacted here). No full manuscript or raw confidential reviewer comment was identified, but the workflow metadata could identify a project if published and should be reviewed by the owner.

## Commands and results

| Command/check | Result |
|---|---|
| `git branch --show-current` | `main` |
| `git remote -v` | No remotes configured. |
| `git status --short` before evidence edits | Clean. |
| `git rev-parse HEAD` | `source commit (redacted)` |
| `git rev-list --all --count` | 13 reachable commits. |
| `git ls-files` | 103 tracked files; only `.env.example` matched the environment-file path check. |
| `npm test` | Passed: 7 test files, 39 tests. Provider responses are mocked; no paid AI calls. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed with Next.js 16.4.6; production routes were emitted. |
| `npm run start` + local HTTP smoke | Passed: login 200; signed-out home redirected 307 to `/login`. Server stopped after the check. |
| Local smoke request | `node -e "Promise.all([fetch('http://localhost:3000/login',{redirect:'manual'}),fetch('http://localhost:3000/',{redirect:'manual'})]).then(async ([login,home])=>console.log(JSON.stringify({login:{status:login.status},signedOutHome:{status:home.status,location:home.headers.get('location')}}))).catch(e=>{console.error(e.message);process.exit(1)})"` — returned only the login status and signed-out redirect. |
| Credential/token history scan | No matches for the listed common credential and token patterns; personal/project metadata findings are described above. |
| Documentation links and `git diff --check` | Passed for README and evidence index / ship record after the Stage 7 edits. |
| Runtime setup | Node.js `v24.21.0`, npm `11.19.0`, `package-lock.json`, and `supabase/config.toml` are present. |

## Setup commands and limitations

- README PowerShell commands and migration order were cross-checked against `package.json`, `package-lock.json`, `.env.example`, `supabase/config.toml`, and the three SQL files under `supabase/migrations/` during Stage 6. They remain documented in the [README](../README.md).
- `npm ci` was not run: it replaces the existing `node_modules` tree and may require package-registry access. The lockfile is present, and the installed dependency tree passed tests, lint, type-check, and build.
- `.env.local` was not read or changed; setup with real Supabase values was not exercised. Supabase CLI start/reset was not run because it can create/reset a local database and Docker availability was not part of this check. No remote migration, authentication, or provider operation was attempted.
- No browser E2E or live cross-account isolation was run. Both remain **unverified**, as recorded in `evidence/04-test.md`. The owner-reported dashboard reload is not a Codex browser verification; the Codex browser bridge was unavailable during Stage 4.

## Publication readiness

The commit builds and runs as a local production app, the README setup path is repository-consistent, and the required quality checks pass. It is **not cleared for public publication** by this preparation: the owner should decide whether to retain or redact the personal attribution, commit author identity, test email fixtures, and owner-reported workflow metadata. A history cleanup would require rewriting history and was not performed.

Before any AI-enabled hosted pilot, disable public signup after provisioning intended accounts and configure provider-side organization spend/usage limits; the app's AI spend limit is per account, not global. Also settle hosted region/retention/access/backups and an account/data-deletion request path. Dedicated-account browser E2E, live cross-account isolation, hosted RLS/auth settings, deployed migration state, accessibility/responsive review, and provider failure/budget behavior remain unverified.

No credentials were exposed in this evidence. No API calls, commit, push, publication, deployment, or Automate-stage work occurred.
