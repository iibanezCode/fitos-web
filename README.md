# FitOS web

Next.js App Router application. The home page shows whether the server can reach
the FastAPI health endpoint.

The integrated stack and its runbook live in the sibling `fitos-infra` checkout.
For web-only development, use Node.js 24 (pinned in `.nvmrc`) and run `npm install`, optionally copy
`.env.example` to `.env.local`, and start `npm run dev`. Use `npm run build` and
`npm run typecheck` to verify changes.

Run the web test suite with `npm test`.
