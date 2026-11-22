# AriadnevFeed frontend

The web app of AriadnevFeed (`feed.ariadnev.com`): TanStack Start rendered on the server and deployed on Cloudflare Workers. This stage ships the toolchain, a client generated from the API contract, Vietnamese and English messages, and one status page that shows the app name, the build version and the current language, with a language switch. Design, components and features come in later stages.

The rules for this repo are in `AGENTS.md` and `.policy/core.md`. The workspace repo holds the full rulebook.

## Requirements

- Node.js 24.22.3 (see `.nvmrc`; `package.json` allows 24.22.3 or later in the 24 line)
- pnpm 12.21.0. `package.json` pins it in `packageManager`, and pnpm 12 switches to that version by itself.
- Docker is not needed.

## Setup and commands

```bash
pnpm install --frozen-lockfile   # installs the locked dependencies and compiles the messages
pnpm dev                         # dev server on http://localhost:3000
pnpm build                       # production build for Workers
pnpm preview                     # serve the build in the Workers runtime on port 4173
```

| Check            | Command                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lint and format  | `pnpm biome ci`                                                                                                                                        |
| Types            | `pnpm tsc --noEmit`                                                                                                                                    |
| Unit tests       | `pnpm vitest run`                                                                                                                                      |
| End-to-end tests | `pnpm playwright test` (builds, serves the build on port 4173, drives Chromium; install the browser once with `pnpm exec playwright install chromium`) |
| Packages         | `pnpm check:packages`                                                                                                                                  |

`pnpm install` runs the Paraglide compiler (the `prepare` script), which writes `src/i18n/paraglide/`. That folder is generated, ignored by git, and rebuilt on every install and every `vite build`.

## The API contract and the generated client

`openapi/v1.json` is the committed contract. `openapi/SOURCE` records where it came from (`source=seed` or `source=backend`), the backend commit, and the SHA-256 of `v1.json`. Orval turns the contract into a `fetch` client and Zod schemas under `src/lib/api/generated/`. Nobody edits those files.

- Regenerate: `pnpm api:generate`.
- Take the contract from the backend: `pnpm api:sync`. It fetches the backend clone next to this repo (`../backend`, or the path in `BACKEND_DIR`), reads `api/openapi/v1.json` from `origin/develop` with `git show` (never from the working tree), updates `openapi/SOURCE`, and regenerates the client.
- Until the first sync the contract is the seed from the shared policy bundle (`.policy/contracts/openapi-seed-v1.json`), which describes only `GET /v1`.
- The `contract` CI job checks the recorded hash and regenerates the client; any difference fails it.

The browser never calls the backend. Server functions and a thin wrapper around the client are added when a page first needs data.

## Languages

Messages live in `src/i18n/messages/vi.json` and `en.json` and are compiled by Paraglide into typed functions (`m.status_running()`); a missing key is a type error. Vietnamese is the base locale. The server picks the locale from the `PARAGLIDE_LOCALE` cookie, then from the `Accept-Language` header, then falls back to Vietnamese. There is no locale prefix in the URL. The status page switches language by setting the cookie and reloading.

`src/server.ts` wraps the TanStack Start handler in the Paraglide middleware, and `wrangler.jsonc` points `main` at it. Pointing `main` at the framework's own server entry would skip the middleware and every request would render in the base locale.

## Decisions taken while scaffolding

- **`nodejs_compat` is off.** The Paraglide middleware needs `AsyncLocalStorage`. On the Workers runtime (`vite preview`, compatibility date 2026-11-19) with the flag off, the cookie beat the header, `Accept-Language: en` gave English, an unsupported language gave Vietnamese, and 60 mixed concurrent requests never saw each other's locale. Turn the flag on only if a later dependency needs it, and write the reason here.
- **TypeScript 7.0.2 works for the whole toolchain.** Route generation, the Paraglide compiler, Orval, Vitest, Playwright, Biome, `vite build` and `tsc` all ran without the `@typescript/typescript6` alias, so none is installed.
- **Prototype boundary is a Biome rule.** `noRestrictedImports` with the patterns `**/prototypes` and `**/prototypes/**` fails on static, side-effect and dynamic imports of `prototypes/` from `src/`.
- **`pnpm-workspace.yaml` allows build scripts for `esbuild` and `workerd` only.** If pnpm reports another package asking to run a build script, stop and report; do not add it.
- **Two pins differ from the plan.** `@tanstack/react-router` is 1.170.46 because `@tanstack/react-start` 1.169.7 depends on exactly that version and 1.169.7 does not exist for the router. `orval` is 8.48.0 because 8.49.0 was less than a day old and pnpm's minimum release age refuses it; bump it by one line once it passes the gate.
- **The Paraglide message-format plugin is a pinned dependency.** The default project template loads it from a CDN at compile time. `@inlang/plugin-message-format` 4.5.0 is installed from npm and referenced by path in `project.inlang/settings.json`, so the compile needs no network and runs only locked code.

## CI

`.github/workflows/ci.yml` runs on pull requests and on pushes to `develop` and `main`:

| Job        | What it does                                                                        |
| ---------- | ----------------------------------------------------------------------------------- |
| `policy`   | The shared workflow from the workspace repo at a pinned commit                      |
| `verify`   | Frozen install, `biome ci`, `tsc --noEmit`, `vitest run`, `vite build`              |
| `contract` | Hash in `openapi/SOURCE` matches `v1.json`; regenerating the client changes nothing |
| `e2e`      | Playwright on Chromium against the production build                                 |
| `licences` | `scripts/check-packages.sh`                                                         |
| `required` | Fails unless every job above succeeded; the branch ruleset requires this one        |

[`scripts/check-packages.sh`](scripts/check-packages.sh) checks resolved package names and licences. Packages reachable from `dependencies` use the library tier. Development and build tools use the standalone tier. A valid SPDX `OR` needs one allowed alternative, and an `AND` needs every term allowed. Parentheses set the grouping. A `WITH` term needs both the base licence and the exact `X WITH exception` entry in that tier. A deny entry overrides an approval for the affected term. Unknown identifiers and malformed expressions fail the check.

## Hooks and changelog

`lefthook install` once per clone. The commit-message, secret-scan, branch-name and protected-branch hooks come from `.policy/lefthook-base.yml`; `lefthook.yml` adds `biome check` on staged files. The changelog is generated at release time with `git-cliff` from `cliff.toml` and is never edited by hand.
