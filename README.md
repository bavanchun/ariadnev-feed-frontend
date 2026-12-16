# AriadnevFeed frontend

The web app of AriadnevFeed (`feed.ariadnev.com`): TanStack Start rendered on the server and deployed on Cloudflare Workers. It holds the screens under `src/routes/` (landing, sign-in, home, feed, account, admin and others) with Vietnamese and English messages, GitHub sign-in through the server, a live feed read from the backend, the design system, and an installable app with an offline page. The feed is the only feature with a data source so far (`src/features/feed/sources/`).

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

| Check            | Command                                                                                                                                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint and format  | `pnpm biome ci`                                                                                                                                                                                                             |
| Types            | `pnpm tsc --noEmit`                                                                                                                                                                                                         |
| Unit tests       | `pnpm vitest run`                                                                                                                                                                                                           |
| End-to-end tests | `pnpm playwright test` (builds, serves the build on `E2E_PORT` (default 4173) and the prototype on `PROTOTYPE_PORT` (default 4174), drives Chromium; install the browser once with `pnpm exec playwright install chromium`) |
| Packages         | `pnpm check:packages`                                                                                                                                                                                                       |

`pnpm install` runs the Paraglide compiler (the `prepare` script), which writes `src/i18n/paraglide/`. That folder is generated, ignored by git, and rebuilt on every install and every `vite build`.

## The API contract and the generated client

`openapi/v1.json` is the committed contract. `openapi/SOURCE` records where it came from (`source=seed` or `source=backend`), the backend commit, and the SHA-256 of `v1.json`. Orval turns the contract into a `fetch` client and Zod schemas under `src/lib/api/generated/`. Nobody edits those files.

- Regenerate: `pnpm api:generate`.
- Take the contract from the backend: `pnpm api:sync`. It fetches the backend clone next to this repo (`../backend`, or the path in `BACKEND_DIR`), reads `api/openapi/v1.json` from `origin/develop` with `git show` (never from the working tree), updates `openapi/SOURCE`, and regenerates the client.
- Until the first sync the contract is the seed from the shared policy bundle (`.policy/contracts/openapi-seed-v1.json`), which describes only `GET /v1`.
- The `contract` CI job checks the recorded hash and regenerates the client; any difference fails it.

The browser never calls the backend. Server functions call it through the wrapper described in [Server side](#server-side-data-session-and-request-protections).

## Server side: data, session and request protections

The browser talks to server functions only. The server functions call the backend, and no token ever reaches the browser.

### Configuration

Every name below is read from the Worker's environment. No value is committed: `wrangler.jsonc` holds the binding and its migration, and nothing else. Locally, copy `.dev.vars.example` to `.dev.vars` (git ignores it) and fill it in; in production the variables and the secret are set on the Worker.

| Name                 | Kind                   | What it is                                                                                                            |
| -------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `API_BASE_URL`       | variable               | Base URL of the backend API. Unset means the app runs in "API not configured" mode.                                   |
| `PUBLIC_ORIGIN`      | variable               | The origin the app is served from. The request check compares `Origin` with it; unset means the request's own origin. |
| `OIDC_ISSUER`        | variable               | Issuer of the sign-in provider (the API), exactly as it publishes it, trailing slash included; never rewritten.       |
| `OIDC_CLIENT_ID`     | variable               | Client id of the web app at the issuer.                                                                               |
| `OIDC_CLIENT_SECRET` | secret                 | Client secret. Its value lives in the vault entry `ARIADNEV_WEB_CLIENT_SECRET`; it is never printed or committed.     |
| `SESSION`            | Durable Object binding | The session store (class `SessionObject`, SQLite storage), declared in `wrangler.jsonc`.                              |

To run against a local backend (`aspire run` in the backend repo), set `API_BASE_URL=http://localhost:18081`, `PUBLIC_ORIGIN=http://localhost:3000`, `OIDC_ISSUER=http://localhost:18081/v1/` and `OIDC_CLIENT_ID=ariadnev-feed-web` in `.dev.vars`, and take the secret from the vault. Without `API_BASE_URL` the app still runs: every feature reports `unavailable`, no request leaves the app, and nobody is signed in.

### The API client

`orval.config.ts` sends every generated request through `apiFetch` in `src/lib/api/client.ts`. It prefixes `API_BASE_URL`, asks for `application/prs.hal-forms+json`, applies an 8 second timeout, keeps the `Authorization` and `If-None-Match` headers a caller sets (`withAccessToken(token)` builds the first), never follows a redirect (a 3xx answer is an `ApiProblem`, so a token cannot leave the API), returns a `304`, turns every other non-2xx answer into an `ApiProblem` (the Problem Details fields plus `status`) and every network failure into `ApiUnreachable`. The module imports `@tanstack/react-start/server-only`, so importing it from client code fails `pnpm build`. `src/lib/api/hal.ts` reads links, embedded resources, templates and the opaque `cursor` inside `next` and `prev` hrefs.

### Feature availability

A feature is on when the root resource (`GET /v1`) carries its link relation; `src/lib/api/features.ts` lists the features and relations, and marks the ones whose names are only expected. Sign-in additionally needs `OIDC_ISSUER`, `OIDC_CLIENT_ID` and an answering discovery document, read at the link the root document gives only when that link stays on the issuer's origin; a failed probe is remembered for 5 seconds, not 60. The `getAvailability` server function returns `available`, `unavailable` or `unreachable` per feature; a screen calls `useFeature(feature)` (React Query key `["root"]`, 60 second stale time). The server keeps the root document and the discovery answer in memory for 60 seconds, so page views cost the backend no extra call; a request that carries a token never uses that memory. The router creates a `QueryClient` for every request, starts the availability and session reads while a page renders, and streams the results to the browser with the page (`@tanstack/react-router-ssr-query`). Defaults: 30 second stale time, no refetch on window focus, one retry for an unreachable API or a server error, none for a 4xx.

### Session, cookie and request protections

- **Store.** One Durable Object per session id (`src/server/session/`). It holds the tokens, the user summary and a CSRF token. `refreshTokens(id, expectedRefreshToken, redeem)` runs the refresh inside the object: one redemption per rotation however many requests ask, the others share its result or adopt the stored tokens, and access, refresh and the newest ID token are replaced together. `redeem` runs in the calling request; only `invalid_grant` ends the session, any other failure leaves the tokens as they were. The tables are created by the first write, so a read of an id nobody signed in with stores nothing, and any call that leaves the object empty wipes its storage. A session ends after 14 idle days or 30 days in all, enforced by an alarm and again on every read. `SessionStore` in `src/server/session/types.ts` is the interface; `durable-session-store.ts` is the only implementation. The same interface keeps the sign-in transaction (`putAuthTransaction`, `takeAuthTransaction`): it is read once and gone, and it expires after 10 minutes.
- **Cookie.** `__Host-av-session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`; the value is 256 random bits in base64url. Only the sign-in callback creates it. Chromium accepts a `Secure` cookie on `http://localhost`; Safari does not, so local sign-in and the tests use Chromium.
- **Request middleware** (`src/server/middleware.ts`, run from `src/server.ts` inside the Paraglide middleware): loads the session named by the cookie, removes a cookie whose session is gone, and adds `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY` to every response. A response for a signed-in visitor also gets `Cache-Control: private, no-store`, so no shared cache and no service worker may keep it. A full script policy with nonces is not part of this stage.
- **CSRF.** Every request whose method is not `GET`, `HEAD` or `OPTIONS` must come from `PUBLIC_ORIGIN` (`Origin`, or `Sec-Fetch-Site: same-origin` when there is no `Origin`) and carry the session's token in `X-CSRF-Token`, or in a hidden `_csrf` field of a form post. Otherwise the answer is `403` Problem Details. A visitor without a session has no token, so nothing state-changing is accepted from them, with one exception: `POST /auth/github` (the sign-in start) needs no token because none exists yet; its origin check still applies. The token reaches the page through `getCsrfToken()`; it works only together with the session cookie.
- **Sign-in routes** (`src/server/auth/`, answered in `src/server.ts` before the router). `/auth/github` (POST from the sign-in form, GET from a link) makes the state, nonce and PKCE verifier on the server, keeps them as a sign-in transaction and gives the browser only its random id in `__Host-av-auth` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 10 minutes) before sending it to the backend's authorize endpoint; a `return` that is not a path on this site becomes `/home`. `/auth/callback` takes the transaction once (a second visit lands on `/sign-in?error=expired`), checks `state` and `iss`, redeems the code at the token endpoint with the verifier and the client secret, validates the ID token, creates the session, and answers `Cache-Control: no-store`. Failures go to `/sign-in?error=` with `access_denied`, `expired`, `invalid` or `unavailable`, never provider text. `POST /auth/sign-out` revokes the refresh token, destroys the session and clears the cookie even when the revoke fails (the access token the backend already issued lives at most 15 more minutes), then redirects through the backend's end-session endpoint. The access token is refreshed when `getSessionSummary()` finds it about to end, once per rotation, inside `waitUntil`, and the person's summary is read again from `GET /v1/me` at sign-in and on each refresh.
- **Feed.** `getFeedPage` and `getFeedItem` map the API's items to the screens' view models. The continuation value a page carries is the API's `next` link; before use the server checks that it is a relative reference to the feed collection with only the `cursor` and `limit` keys and then builds the request itself. A story whose original address is not `http` or `https` is left out with one server warning (its id and the reason, never the address). `src/server/public-cache.ts` keeps up to 200 public answers per isolate with their ETags and revalidates them with `If-None-Match`.
- **Unknown items.** The detail routes (a story `/feed/<id>`, a digest day `/digest/<date>`, a repository `/repos/<owner>/<name>` and a comparison `/compare?ids=`) load their item before they render, into the cache entry the screen reads (`src/app/reject-unknown-item.ts`). When the API answers 404, the app answers HTTP 404 with the not-found screen; any other API error leaves the screen's generic error state. When the API does not offer the feature, or no source in `src/features/*/sources/` can show it, nothing is asked and the screen shows its unavailable state; today only the feed has a source.
- **View models only.** Server functions return what a screen shows, never an access, refresh or ID token. `getSessionSummary()` returns `null` or `{ displayName, githubLogin, avatarUrl, roles }`; `roles` holds the role names `GET /v1/me` reports and is empty when the answer has none.

### Local sign-in, journeys and the signed-in visual project

The backend registers only `http://localhost:3000/auth/callback` locally, so these runs use port 3000 and nothing else may hold it (`lsof -i :3000`). Start the backend with its development sign-in (`aspire run --apphost src/AriadnevFeed.AppHost/AriadnevFeed.AppHost.csproj -- <options>`, with `ARIADNEV_WEB_CLIENT_SECRET` exported silently as its README says). The two runs below need separate backend starts. The journey and auth-flow run takes `--github-stand-in --seed-feed` without `--dev-admin`: the feed journey needs the seeded 30-entry feed for its second page, and `--dev-admin` makes the stand-in ask which account signs in. The signed-in visual run takes `--github-stand-in --dev-admin`. Put the secret into `.dev.vars` as `OIDC_CLIENT_SECRET` through the vault (never print it), and use Chromium. The preview Worker reads its settings from `.dev.vars` only; variables exported in the shell do not reach it, and sign-in then stays disabled. So `.dev.vars` also holds `API_BASE_URL=http://localhost:18081`, `PUBLIC_ORIGIN=http://localhost:3000`, `OIDC_ISSUER=http://localhost:18081/v1/` and `OIDC_CLIENT_ID=ariadnev-feed-web`, one per line.

```bash
OIDC_ISSUER=http://localhost:18081/v1/ E2E_PORT=3000 PROTOTYPE_PORT=4139 pnpm playwright test tests/e2e/journey tests/e2e/auth-flow   # feed, sign-in, sign-out and the security checks
E2E_PORT=3000 PROTOTYPE_PORT=4139 pnpm playwright test --project=signed-in-visual              # signs in first, then runs the checks in tests/e2e/signed-in
```

CI has no backend. Its default projects (`chromium` and `reduced-motion`) leave out `tests/e2e/journey/`, `tests/e2e/auth-flow/` and `tests/e2e/signed-in/`. The `journey` project (the first two folders) exists only when asked for by path or with `E2E_BACKEND=1`. The signed-in projects exist only with `--project=signed-in-visual` or `E2E_SIGNED_IN=1`. The default suite checks the sign-in routes with no backend (`tests/e2e/bff/auth-routes.spec.ts`).

`signed-in-visual` runs everything in `tests/e2e/signed-in/`: comparisons of the home, account and admin screens, the check that every admin address answers a member with 403, the account menu button's name (the initials it shows, then its label) with axe, and the home page's height through hydration. It depends on `signed-in-setup` (`tests/e2e/support/sign-in.setup.ts`), which signs in through the development sign-in twice, choosing the development member and then the development admin on the stand-in's account page, and writes `.auth/member.json` and `.auth/admin.json` (git-ignored; paths in `tests/e2e/support/session-states.ts`). The admin setup fails with a message when the backend runs without `--dev-admin`. The project runs as the member; `admin.visual.spec.ts` uses the admin session. Setting `E2E_MEMBER_STATE` or `E2E_ADMIN_STATE` to a ready state file uses that session and leaves out the matching setup. `home-stable-first-paint.spec.ts` opens its own browser context for each viewport and theme and gives it the project's session, so it signs in like the other signed-in checks.

The signed-in visual set does not pass as a whole: the 32 admin frames of `admin.visual.spec.ts` (eight admin routes in both themes on a desktop and a phone) fail until the admin API exists, because until then the product shows its admin unavailable state. This is tracked in [#83](https://github.com/bavanchun/ariadnev-feed-frontend/issues/83), by the owner's decision of 2026-12-13. `admin.visual.spec.ts` needs the session of an admin account: the development admin (backend `--dev-admin`, which needs the backend's `roles` in `GET /v1/me`) or the file `E2E_ADMIN_STATE` names.

Ranking data also needs a local backend with repository history. Start the backend with `aspire run --apphost src/AriadnevFeed.AppHost/AriadnevFeed.AppHost.csproj -- --github-stand-in --seed-repositories`, and export `ARIADNEV_WEB_CLIENT_SECRET` silently first, as the backend README says. This option tracks the stand-in's repositories and writes 40 days of made-up star counts for them, so the rankings and repository pages have figures to show. It works only in the Development environment, and only in Debug builds of the backend. While it runs, `POST /development/repositories/next-day` on the Ingestion health listener adds one more day of counts and publishes that day's rankings. The listener is `http://localhost:18082` and binds to loopback only, so run `curl --fail -X POST http://localhost:18082/development/repositories/next-day` from the same machine. The response carries the new `asOf` date. An open rankings page refreshes by itself, because the live stream sends a `rankings-published` notice for each publication and the page refetches the rankings it shows.

## Languages

Messages live in one folder per area, `src/i18n/messages/<area>/vi.json` and `en.json`, and are compiled by Paraglide into typed functions (`m.common_status_running()`); a missing key is a type error. The areas are `common`, `kit`, `ui-inputs`, `ui-overlays`, `ui-display`, `charts`, `palette`, `landing`, `auth`, `core`, `home`, `account`, `admin` and `pwa`, and every file is listed in `project.inlang/settings.json`. A key is snake_case and starts with its area (`common_`, `ui_inputs_`, ...). A key may be defined in one file only, and both languages must define the same keys; `tests/unit/messages.test.ts` checks both. Vietnamese is the base locale. The server picks the locale from the `PARAGLIDE_LOCALE` cookie, then from the `Accept-Language` header, then falls back to Vietnamese. There is no locale prefix in the URL. The language switch (top bar, system screens, landing page, account preferences, command palette and the status page) goes through `switchLocale` in `src/lib/locale/switch-locale.ts`, which writes the cookie and reloads, so the server renders the new language. Where the Cookie Store API exists, the reload waits for a read through it; this is not a guarantee, and a browser without it may come back in the old language. In the browser the language is read from the `<html lang>` the server rendered, for as long as the page lives (`src/lib/locale/rendered-locale.ts`), so the text and `lang` agree.

Numbers, percentages, signed figures, relative times and dates go through `src/lib/format/`, which uses the current locale, the time zone `Asia/Ho_Chi_Minh` and the true minus sign (U+2212). Do not call `Intl` directly in a component.

`src/server.ts` wraps the TanStack Start handler in the Paraglide middleware, and `wrangler.jsonc` points `main` at it. Pointing `main` at the framework's own server entry would skip the middleware and every request would render in the base locale.

## Design foundation

The approved design is the prototype in `prototypes/depth-v2/`. Its values reach the product through these layers, and nothing else may hold a raw design value.

- **Tokens.** `src/styles/tokens.css` declares every custom property of the prototype's `tokens.css` with the same name, value and selector scope (dark on `:root`, light under `data-theme="light"`, reduced motion under `prefers-reduced-motion` and `data-motion="reduce"`). `tests/unit/tokens.test.ts` compares the two files and fails on any difference, so a change to a token starts in the prototype.
- **Tailwind.** `src/styles/theme.css` removes Tailwind's default theme and maps the tokens into its namespaces with `@theme inline`; there is no stock palette, radius or shadow. A utility whose name equals a token name (`font-sans`, `shadow-1`, `ease-out`, `blur-md`, `tracking-num`) is declared with `@utility` instead, because registering it as a theme key would emit a variable that references itself. Spacing steps follow the tokens: `p-4` is 16px and `p-8` is 40px. Breakpoints are named for every width where the prototype changes layout: `phone-s` 420, `phone` 480, `phone-l` 560, `sm` 640, `tablet-s` 720, `md` 768, `tablet` 900, `laptop-s` 1000, `lg` 1024, `laptop` 1100 and `xl` 1200 px. `min-tablet:` applies from 900px up and `max-tablet:` below 900px (the prototype's `max-width: 899px`); `tests/unit/breakpoints.test.ts` fails when the prototype queries a width with no breakpoint.
- **No raw values.** `tests/unit/no-raw-colours.test.ts` fails on a hex colour or a colour function anywhere in `src/` outside `tokens.css` and `fonts.css`. `tests/unit/no-arbitrary-values.test.ts` fails on a Tailwind arbitrary value such as `p-[13px]`; only a token reference (`w-[var(--sidebar-w)]`) or a `calc()` over token references is allowed.
- **Classes.** `cn()` in `src/lib/cn.ts` joins class names and resolves conflicts for the custom scales. `src/styles/base.css` holds the page, focus ring, scrollbar and type-role utilities (`t-display`, `t-h1` to `t-h4`, `t-lead`, `t-body`, `t-secondary`, `t-caption`, `t-mono`, `t-num`) and the `hero-light` utility; `theme.css` adds `t-ui`, `t-sm`, `t-label`, `t-repo` and `shadow-inset-highlight`.
- **Fonts.** Plus Jakarta Sans, JetBrains Mono and Big Shoulders are self-hosted from the Fontsource variable packages with their latin, latin-ext and vietnamese subsets (`src/styles/fonts.css`). The page preloads the latin and vietnamese files of Plus Jakarta Sans. No request goes to Google Fonts or any other host; the end-to-end test checks it.
- **Theme and motion settings.** Two cookies, both readable by the client: `av-theme` (`dark` or `light`, default `dark`) and `av-motion` (`auto` or `reduce`, default `auto`); both last one year. The root route reads them on the server and renders `<html data-theme>` and, for reduced motion, `data-motion="reduce"`, so the first paint has the right theme. `setTheme(next, origin)` in `src/lib/theme/` changes the attribute and the cookie and reveals the new theme as a circle from `origin` with the View Transitions API; it skips the reveal when motion is reduced or the API is missing. `setMotionPreference` in `src/lib/motion/` does the same for motion.
- **Motion.** `MotionProvider` wraps the app in Motion's `LazyMotion` (strict) and `MotionConfig`, which reduces every animation under `av-motion=reduce` and follows the system setting otherwise. The feature set is `domMax`, loaded after the first paint, because layout animation and drag are not in `domAnimation`. Components use the `m.*` elements. `src/lib/motion/tokens.ts` holds the durations and easings for code; `tests/unit/motion-tokens.test.ts` keeps them equal to the CSS tokens.

### UI kit and fidelity checks

`/kit` is the living kit: foundation sections (themes, colour, type, space, motion, icons) under a "Sample content" banner, `noindex`, in every build. Each section is a file in `src/features/kit/sections/`; fixtures live in `src/features/kit/fixtures/` and are documentation, not product data. The full process is in [docs/design-system.md](docs/design-system.md).

```bash
pnpm playwright test                                          # everything, both servers started for you
pnpm playwright test "\.(visual|a11y)\.spec"                 # fidelity comparisons and axe only
pnpm playwright test --project=reduced-motion                 # the reduced-motion specs (tagged @motion)
E2E_PORT=4110 PROTOTYPE_PORT=4111 pnpm playwright test        # other ports, when 4173 or 4174 is taken
```

End-to-end specs live in the folder of their area (`account/`, `admin/`, `components/` for the kit, `core/`, `home/`, `landing/`, `palette/`, `pwa/`, `shell/`): the behaviour, `*.a11y.spec.ts` and `*.visual.spec.ts` files of one screen sit together, and only the tolerances stay in `tests/e2e/visual/`. CI splits the end-to-end job into five shards. Playwright cuts the alphabetical file list into blocks of equal test count and ignores test time, so keep one visual spec per screen (or smaller), at most about 80 tests per file, and when a file is added or moved, list the shards (`pnpm playwright test --list --shard=N/5`) and check that the slow visual specs are spread over them instead of piling up in one block.

Each comparison writes the prototype, product and diff images into the HTML report (`playwright-report/`) and, for a first look, into `test-results/fidelity/`. Both folders are ignored by git.

A state the design has no screen for (rankings still collecting history, a repository without unstars, a repository with a short history) is held to the product's own picture instead, in `tests/e2e/core/core-screens.visual.spec.ts-snapshots/`. Record a changed picture with the Chromium that `pnpm exec playwright install chromium` installs, and look at it before committing:

```sh
pnpm playwright test tests/e2e/core/core-screens.visual.spec.ts -g "looks as recorded" --update-snapshots=changed
```

CI is what the pictures must match. When it draws one differently, take the `*-actual.png` from the failed shard's report.

### First-load size

`scripts/measure-first-load.mjs` measures the scripts a route asks for before its first contentful paint and by the end of its first load, against a running production build. Each run uses a new browser context with no cache and no service worker, a phone-sized screen, and the network and CPU slowed as in Lighthouse's mobile profile. The size of each script is the gzip size (level 9) of the file as the server sends it. The script also reports the first contentful paint and the layout shift of each run.

```bash
pnpm build && pnpm exec vite preview --port 4152 --strictPort   # in one terminal
node scripts/measure-first-load.mjs --base http://localhost:4152 --runs 3 / /feed /home
```

The stage limit for the scripts `/` needs before its first paint is 200 kB gzip.

## Installable app

The app is a PWA: a web manifest, icons, a service worker and an offline page. Everything lives in `src/pwa/`, except the files the browser needs at fixed addresses (`public/manifest.webmanifest`, `public/icons/`).

- **Build.** `@serwist/vite` 9.5.15 builds `src/pwa/sw.ts` into `dist/client/sw.js` and fills its precache list with the hashed scripts, styles and fonts of `dist/client`. The plugin skips its own step when the top-level build is a server build, which it is with the Cloudflare plugin, so `vite.config.ts` calls the plugin's generator itself after the client environment is written. The paths it is given must be absolute. `/sw.js` is served from the site root, so its scope is `/`.
- **What the worker handles.** Only the precached build files and page navigations. A call to a server function or the API is never routed through it, so it cannot reach a cache. Navigations to `/sign-in`, `/auth/*` and `/_serverFn` are the exception: the worker does not handle them, so the server alone answers. Other navigations go to the network. A live page has no time limit, and the browser is sent to `/offline?to=<page>` only when the network request fails; the worker serves that page from its own cache. Only digest pages (`/digest/<name>`) have a 3 second limit, after which a saved copy, if there is one, is shown. The offline page is stored at install from a request without cookies.
- **What may be stored.** Public digest pages only, under the cache `digest-pages` (at most 14 entries, 14 days), and only when the response carries `X-AV-Cacheable: public`. A response with `Cache-Control: private` or `no-store`, a `Set-Cookie`, a redirect, or any path under `/auth`, `/account`, `/admin`, `/api` or `/_serverFn` is refused, whatever else it carries. The rules are plain functions in `src/pwa/cache-rules.ts` with unit tests. No route sets the header yet; the digest routes will, for requests without a session.
- **Updates.** The worker never skips waiting on its own. When a new version is waiting, a toast says so with Reload; Reload activates it and loads the page again. Registration waits 3 seconds after the load event and then for an idle moment, at most 2 more seconds (a 2 second timer where `requestIdleCallback` is missing). It happens only in production builds, so `pnpm dev` has no worker.
- **Install.** The browser's install prompt is kept when it fires and offered as "Install app" in the account menu and the command palette; on Safari for iPhone and iPad, which has no prompt, the same action opens a dialog with the three steps. Nothing is shown unprompted. Going offline shows one polite toast; coming back shows nothing.
- **Icons.** `node scripts/render-app-icons.mjs` renders the brand mark with Playwright into `public/icons/` (192, 512, maskable 512 and the 180 px home screen icon), using the dark theme colours from `tokens.css`. The PNGs are committed; run the script only when the mark changes.
- **Colours.** `public/manifest.webmanifest` holds the dark page colour as a literal because JSON cannot read a token; `tests/unit/pwa-manifest.test.ts` fails when it differs from `tokens.css`. The `theme-color` metas are read from `tokens.css` at build time.

To try it offline: `pnpm build && pnpm preview`, open the app in Chromium, wait for the worker to become active (Application panel, Service Workers), then switch the network to Offline in the Network panel and open another page. The end-to-end tests in `tests/e2e/pwa/` do the same with Playwright.

## Decisions taken while scaffolding

- **`nodejs_compat` is off.** The Paraglide middleware needs `AsyncLocalStorage`. On the Workers runtime (`vite preview`, compatibility date 2026-11-19) with the flag off, the cookie beat the header, `Accept-Language: en` gave English, an unsupported language gave Vietnamese, and 60 mixed concurrent requests never saw each other's locale. Turn the flag on only if a later dependency needs it, and write the reason here.
- **TypeScript 7.0.2 works for the whole toolchain.** Route generation, the Paraglide compiler, Orval, Vitest, Playwright, Biome, `vite build` and `tsc` all ran without the `@typescript/typescript6` alias, so none is installed.
- **Prototype boundary is a Biome rule.** `noRestrictedImports` with the patterns `**/prototypes` and `**/prototypes/**` fails on static, side-effect and dynamic imports of `prototypes/` from `src/`.
- **Durable Objects run under `vite preview`.** A SQLite-backed `SessionObject` exported from `src/server.ts` was created, written, read and expired by alarm in a production build served by `vite preview` with `@cloudflare/vite-plugin` 1.70.1, so the D1 fallback is not needed. `nodejs_compat` stays off.
- **The Workers runtime types are a small hand-written declaration.** `src/server/cloudflare-workers.d.ts` declares only the part of `cloudflare:workers` the app uses (the Durable Object base class, its SQL storage and `env`); the generated type file would pull the whole runtime into every type check.
- **`pnpm-workspace.yaml` allows build scripts for `esbuild` and `workerd` only.** If pnpm reports another package asking to run a build script, stop and report; do not add it.
- **Two pins differ from the plan.** `@tanstack/react-router` is 1.170.46 because `@tanstack/react-start` 1.169.7 depends on exactly that version and 1.169.7 does not exist for the router. `orval` is 8.48.0 because 8.49.0 was less than a day old and pnpm's minimum release age refuses it; bump it by one line once it passes the gate.
- **Biome parses Tailwind at-rules.** `biome.json` sets `css.parser.tailwindDirectives`, without which `@theme` and `@utility` are parse errors. No rule is relaxed.
- **`tslib` (0BSD) arrives with `motion`.** The licence is not on the library tier of the shared allow list yet, so `pnpm check:packages` reports it until the policy approves it.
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

On a pull request, `e2e` leaves out the design kit comparisons (the `kit-*.visual.spec.ts` files under `tests/e2e/`) when [`scripts/kit-comparison-inputs.mjs`](scripts/kit-comparison-inputs.mjs) finds no changed file that can reach `/kit` or its prototype. The script follows the imports of the kit route and the app shell, `import.meta.glob` included, and treats unknown files outside `src/` as inputs; when it cannot follow an import it runs the comparisons. Pushes to `develop` and `main` always run the full suite, so a missed input still shows up after the merge.

[`scripts/check-packages.sh`](scripts/check-packages.sh) checks resolved package names and licences. Packages reachable from `dependencies` use the library tier. Development and build tools use the standalone tier. A valid SPDX `OR` needs one allowed alternative, and an `AND` needs every term allowed. Parentheses set the grouping. A `WITH` term needs both the base licence and the exact `X WITH exception` entry in that tier. A deny entry overrides an approval for the affected term. Unknown identifiers and malformed expressions fail the check.

## Hooks and changelog

`lefthook install` once per clone. The commit-message, secret-scan, branch-name and protected-branch hooks come from `.policy/lefthook-base.yml`; `lefthook.yml` adds `biome check` on staged files. The changelog is generated at release time with `git-cliff` from `cliff.toml` and is never edited by hand.
