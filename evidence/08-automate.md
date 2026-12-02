# Stage 8 — Automate

Added the ResearchFlow AI CI workflow in `.github/workflows/ci.yml`.
It runs on pushes to `main` and pull requests targeting `main`, and can
also be started manually.

The workflow uses Ubuntu and Node.js 24 to install dependencies with
`npm ci`, run tests, lint, build the application, and check TypeScript types.

[CI run #1](https://github.com/Harsh456B/ResearchFlow-AI/actions/runs/46845540182)
completed successfully in 50 seconds on `main` at commit `571c399`.
