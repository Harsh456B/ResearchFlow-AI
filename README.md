# ResearchFlow AI

A focused publication tracking workspace for an individual researcher. The application is in Phase 1 (Application Foundation): the current interface uses synthetic demonstration data; authentication, database persistence, citation lookup, reviewer AI, and other live integrations are not implemented yet.

## Run locally

Requirements: Node.js 20.9 or newer and npm.

1. Install dependencies with `npm install`.
2. Optionally copy `.env.example` to `.env.local`. Phase 1 does not require environment variables.
3. Start the development server with `npm run dev`.
4. Open [http://localhost:3000](http://localhost:3000).

Use `npm run lint`, `npm run typecheck`, and `npm run build` for the current quality checks.

## Configuration status

`.env.example` lists planned Supabase and server-side OpenAI variable names with empty values. The UI does not make network calls, and no credentials are required or supplied. Keep real values in `.env.local` or a deployment secret store; never add them to source control. `NEXT_PUBLIC_` variables are browser-visible, so the OpenAI key and Supabase service role key must remain server-only.

## Application structure

- `src/app/` contains App Router pages and global styles.
- `src/components/` contains shared workspace UI.
- `src/lib/` has reserved modules for data, schemas, Supabase, AI, and Crossref integrations.
- `supabase/migrations/` and `tests/` are reserved for later phases.
- `docs/` contains the product understanding and plan; `evidence/` records actual lifecycle work.
