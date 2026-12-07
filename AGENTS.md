# AGENTS.md

Guidance for coding agents working in this repository. `CLAUDE.md` imports this file; edit here only.
What the site is and how it works is in [README.md](README.md).

## Two things share this repository

- **The installers**, served by a Cloudflare Worker (`worker/`, `installer/`, `page/`, `tools.json`,
  deployed by `terraform/`). The Worker answers only each tool's own paths (`/<tool>` and
  `/<tool>/*`), and each of those paths skips Cloudflare Access, so a one-line install never meets a
  sign-in page. Adding a tool to `tools.json` adds both.
- **The developer dashboard**, every other path on `cloudwalksolutions.dev`: a static Next.js export
  (`app/`, gateway calls in `lib/`) built and deployed by the CloudWalk platform (`.cloudwalk/workflows/`,
  `Dockerfile`, `nginx.conf`, `helm/values/`). It reads the dev gateway under `/v1/` on its own
  origin, which Cloudflare routes to the gateway, so it has no backend and holds no credentials.
  Its purpose is to guide developers into developing: one clean page of tools, first steps and
  your apps. It names no app; every app and its state comes from the gateway, and each app's
  details live on that app's own page, not here.

## Working here

- This repository is public: no real app, tenant, host or person names in code, tests, fixtures,
  commits or pull requests. Use made-up ones (`acme`, `shop`).
- yarn and Cypress only; never npm or Playwright.
- The user's dev server (`yarn dev`, port 3020) is theirs. Build and serve on a port of your own.
- The page is tested with Cypress in `cypress/e2e/` against stubbed `/v1/` responses, asserting on
  `data-testid`. Write the failing test first.
- The Worker is tested with `yarn test:worker`; the `live` job checks the deployed site after every
  apply.
- User-facing text is plain: "Loading…", not a description of what the page is doing.
