# AriadnevFeed frontend

The web app of AriadnevFeed, a public bilingual (Vietnamese/English) developer feed at `feed.ariadnev.com`. It is a TanStack Start app rendered on the server and deployed on Cloudflare Workers. It holds the app's screens, GitHub sign-in through the server, the live feed, the design system and the installable app with its offline page. AI agents write the code; the project owner reviews it.

This repo is one of four (workspace, backend, frontend, infra). The rulebook lives in the workspace repo under `docs/rules/`; the shared core rules are copied here as `.policy/core.md`.

## Read before you change anything

1. This file.
2. `.policy/core.md` (the sixteen core rules, in full).
3. The topic rules your task touches, in the workspace repo: `frontend.md`, `api-contract.md`, `testing.md`, `security.md`, `dependencies-and-licences.md`.
4. `README.md` for setup, commands and the decisions already taken.

## Commands

Run them with the Node version in `.nvmrc`; pnpm switches to the version pinned in `package.json` by itself.

| Command                             | What it does                                                           |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`    | Install the locked dependencies and compile the messages               |
| `pnpm dev`                          | Dev server on port 3000                                                |
| `pnpm biome ci`                     | Lint and format check                                                  |
| `pnpm tsc --noEmit`                 | Type check                                                             |
| `pnpm vitest run`                   | Unit tests                                                             |
| `pnpm build`                        | Production build for Workers                                           |
| `pnpm playwright test`              | End-to-end, fidelity and axe tests (`E2E_PORT`, `PROTOTYPE_PORT`)      |
| `pnpm api:generate`                 | Regenerate the client from `openapi/v1.json`                           |
| `pnpm api:sync`                     | Take the contract from the backend's `develop` branch, then regenerate |
| `node scripts/render-app-icons.mjs` | Render the app icons into `public/icons/` (only when the mark changes) |
| `pnpm check:packages`               | Package names and licences against the shared policy lists             |

## Layout

| Path                        | What it is                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/`               | File-based routes: the root route, the status page and `/kit`                                                                                                                                     |
| `src/features/kit/`         | The `/kit` sections, fixtures (documentation only) and `kit.css`                                                                                                                                  |
| `src/components/`           | `icon/` (Icon, names, owned marks and redrawn glyphs) and `ui/actions/button-variants.ts`                                                                                                         |
| `src/styles/`               | `tokens.css` (the only place for raw design values), `theme.css` (Tailwind mapping), `fonts.css`, `base.css`                                                                                      |
| `src/lib/`                  | `cn.ts`, `theme/`, `motion/` (provider, tokens, cookies) and `format/` (numbers, dates)                                                                                                           |
| `src/lib/api/`              | Server-only `client.ts` (the request function behind Orval), `hal.ts`, `problem.ts`, `features.ts`, `availability.ts`                                                                             |
| `src/lib/query/`            | `QueryClient` defaults, the availability and session server functions, `useFeature`, `useSession`                                                                                                 |
| `src/pwa/`                  | Service worker source, its cache rules, registration, install action and the offline page; `public/` holds the manifest and icons                                                                 |
| `src/server/`               | Server only: env, request middleware, CSRF, security headers, the session store and its Durable Object, `auth/` (sign-in start, callback, refresh, sign-out)                                      |
| `src/i18n/messages/`        | Catalogues per area, `<area>/vi.json` and `en.json`; `src/i18n/paraglide/` is generated, never committed                                                                                          |
| `src/lib/api/generated/`    | Orval client and Zod schemas; generated, never edited by hand                                                                                                                                     |
| `openapi/`                  | The committed contract `v1.json` and `SOURCE` (origin and SHA-256)                                                                                                                                |
| `prototypes/`               | Design prototypes; never imported from `src/`                                                                                                                                                     |
| `scripts/`                  | `api-sync.sh`, `check-packages.sh`, `serve-prototype.mjs`, `measure-first-load.mjs`                                                                                                               |
| `tests/unit/`, `tests/e2e/` | Vitest, Playwright; specs sit in area folders; helpers in `tests/e2e/support/`; `journey/`, `auth-flow/`, `signed-in/` need the local backend (or, for `signed-in/`, a state file); CI skips them |
| `.policy/`                  | Generated shared policy bundle; never edit it                                                                                                                                                     |

## Rules that bite most often

- Every user-facing string comes from the message catalogues, in both languages. No hard-coded text in routes.
- Every design value comes from a token. No colour literal in `src/` outside `src/styles/tokens.css`, and no Tailwind arbitrary value such as `p-[13px]`; `w-[var(--sidebar-w)]` is allowed. `tests/unit/tokens.test.ts` keeps `tokens.css` equal to the prototype's, so a token changes in the prototype first. Tailwind's stock palette, radii and shadows do not exist here.
- A message key is snake_case, starts with its area (`common_`, `ui_inputs_`, ...) and lives in that area's files only. Both languages define the same keys.
- The browser never calls the backend and never sees a token. Call the API from server functions through the generated client, return view models, and never import `src/server/**` or `src/lib/api/client.ts` from client code (the build fails when you do). Environment names, modes and the session cookie are in [the README](README.md#server-side-data-session-and-request-protections).
- A screen asks `useFeature(feature)` whether the API offers a feature and renders the designed unavailable state when it does not; a new feature adds one relation to `src/lib/api/features.ts`.
- Every state-changing request needs the session's `X-CSRF-Token` header. Sessions are created only by sign-in.
- The service worker stores a response only when the server marked it `X-AV-Cacheable: public`, and never one that is `private` or `no-store`, sets a cookie or sits under `/auth`, `/account`, `/admin`, `/api` or `/_serverFn`. The rules are in `src/pwa/cache-rules.ts`; change them only together with their tests. Navigations to `/sign-in`, `/auth/*` and `/_serverFn` never go through the worker. A live page has no network time limit; only digest pages have one. How to try the worker offline is in [the README](README.md#installable-app).
- Switch language only through `switchLocale` in `src/lib/locale/switch-locale.ts`, never by calling Paraglide's `setLocale` and reloading yourself. The page keeps the language the server rendered it in until the reload.
- Format numbers and dates with `src/lib/format/`, never with `Intl` in a component. Animate with the `m.*` elements from `motion/react-m` inside `MotionProvider`, and read durations and easings from `src/lib/motion/tokens.ts`.
- The client under `src/lib/api/generated/` is regenerated, not edited. The `contract` CI job fails on any difference.
- The screenshots of product-only states in `tests/e2e/core/core-screens.visual.spec.ts-snapshots/` are drawn by the Playwright noble image. Run and record them with that browser, as [the README](README.md#ui-kit-and-fidelity-checks) says.
- Nothing in `src/` imports from `prototypes/`; Biome fails the build when it does.
- Exact version pins only, including tools. Read the current docs before adding or bumping a package, and check it against the licence and name lists.
- A `WITH` exception needs approval for the exact licence and exception pair. See [the package check in the README](README.md#ci).
- Never disable, skip or loosen a check. Never commit secrets or dotenv files. `wrangler.jsonc` holds no secret values.
- Branches, commits and pull requests follow the workspace rules (GitFlow names, Conventional Commits in English, squash into `develop`, no direct push to `main` or `develop`).

## Before you finish

```bash
pnpm biome ci && pnpm tsc --noEmit && pnpm vitest run && pnpm build
pnpm playwright test                              # when pages or locale handling changed
bash scripts/check-packages.sh                    # when dependencies changed
bash .policy/check-docs-parity.sh .               # translations present and current
lefthook run pre-commit                           # secret scan on staged files
```

Update `README.md` and `AGENTS.md` and their Vietnamese translations under `docs/vi/_root/` when behaviour, setup or commands change.

## Skills

| Work                                     | Skill                                           |
| ---------------------------------------- | ----------------------------------------------- |
| Current library or tool versions         | `ak-docs-seeker` (always before pinning)        |
| TanStack Start, router, server functions | `ak-tanstack`                                   |
| Components and UI patterns               | `ak-frontend-development`, `ak-frontend-design` |
| Tailwind                                 | `ak-ui-styling`                                 |
| Tests                                    | `ak-web-testing`, `ak-test`                     |
| Failure with unknown cause               | `ak-debug` (always before fixing)               |
| Review before merge                      | `ak-code-review`                                |
| Commit, push, pull request               | `ak-git`, `ak-github`                           |
| Docs, `AGENTS.md`, `CLAUDE.md`           | `ak-docs`, `ak-folder-context`                  |

## When blocked

Stop and report what you tried, what failed and what you need. Do not work around a rule, a missing prerequisite or a failed check. Report improvements outside your task as suggestions; do not make them.
