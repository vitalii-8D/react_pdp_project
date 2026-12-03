# React Router v8 SSR — best practices for design and implementation

Shared instructions for the `design-first` and `implement` skills (`.claude/skills/`). They tell you **which best-practice sources to load** for a React Router v8 Framework Mode app with SSR that talks to a separate backend API, and **how to read Vercel's Next.js-oriented rules** in this kind of app.

Nothing here is specific to one repository. Project helpers (auth, URL building, API client wrappers, form-field constants, UI kit, styling) are named generically; find the project's actual ones in its `CLAUDE.md` and code.

Order of authority when rules conflict:

1. The project's own `CLAUDE.md` (and the docs it points to): house rules always win.
2. The installed React Router docs (`node_modules/react-router/docs/`), reached through the `react-router` skill. They match the installed version exactly.
3. This file.
4. The `react-best-practices` skill (Vercel), read through the mapping in §5.

Record every place a lower source was overridden by a higher one (in the design doc's / DFA's best-practices section).

---

## 1. Preconditions

Confirm before applying anything below:

| Check | Where | If it fails |
|---|---|---|
| React Router **v8** Framework Mode | `package.json`: `react-router` and `@react-router/dev` at `8.x` | These instructions target v8 only. Tell the user the installed version and ask whether to continue; on v7 several APIs differ (e.g. middleware behind the `v8_middleware` future flag) |
| SSR enabled | `react-router.config.ts`: `ssr` absent or `true` | SPA mode (`ssr: false`) → the server-side rules (loaders on the server, `.server` modules, headers) don't apply as written; tell the user |
| App location | `react-router.config.ts` `appDirectory` (default `app`), and the package folder in a monorepo | Use the real paths everywhere below; run scripts from the app's package folder |
| Separate backend API | `CLAUDE.md` / the API client in server modules | If loaders talk to a database directly, these instructions don't cover the data layer; tell the user |

## 2. Sources to load

| Source | How | What it is for |
|---|---|---|
| `react-router` skill (official) | `Skill` tool → `react-router`, then its `references/framework-mode.md` | Framework correctness: route config, route module exports, loaders/actions, fetchers, pending UI, rendering, meta, middleware, type safety |
| Installed RR docs | `node_modules/react-router/docs/…` (paths in §4) | Version-exact API details. Check the `[MODES: framework …]` marker before applying a doc |
| `react-best-practices` rules (Vercel) | **Don't invoke the skill** (its `SKILL.md` is only a rule index). `Read` the rule files §4 names directly: `.claude/skills/react-best-practices/rules/<rule>.md`. For a topic §4 doesn't map, list `rules/` (files are named `<section>-<rule>.md`; sections are described in `rules/_sections.md`) and pick by name | React performance: waterfalls, bundle size, re-renders, hydration, JS hot paths |

**A skill isn't installed** → tell the user once and offer to install it into the project's `.claude/skills/`:

- `react-router`: `npx skills add remix-run/react-router@react-router`; it is also bundled in the `create-react-router` npm package under `dist/agent-skills/react-router/`.
- `react-best-practices`: `npx skills add vercel-labs/agent-skills@vercel-react-best-practices`.

If the user declines, continue with this file, the installed docs and `CLAUDE.md`.

Don't read everything. Pick the topics the task actually touches (§4) and read those docs and rules in full.

---

## 3. React Router v8 SSR checklist

"Server" means code that runs only in `loader` / `action` / middleware / server-only modules (`*.server.ts` files or `.server/` folders, which the build keeps out of the browser bundle).

### Data loading

- **Route data comes from `loader`**, not `useEffect` + `fetch` + state. Fetch on the client only for data that is genuinely client-only (live sockets, browser APIs, direct uploads to storage), and the design must say why. Docs: `start/framework/data-loading.md`, `explanation/server-client-execution.md`.
- **`clientLoader` / `clientAction`** are for augmenting or replacing server data in the browser (client caches, browser-only sources). A `clientLoader` that runs on hydration (`clientLoader.hydrate = true`) needs a `HydrateFallback`. Docs: `how-to/client-data.md`.
- **No waterfalls inside a loader.** Start independent requests together (`Promise.all`) and await only where a later call needs an earlier result. *(Vercel: `async-parallel`, `async-defer-await`, `async-api-routes`, `server-parallel-nested-fetching`)*
- **Nested route loaders already run in parallel.** Don't make a child loader re-fetch what a parent loader returns; read it with `useRouteLoaderData` / `matches`.
- **Return only what the UI renders.** The loader's return value is serialized into the HTML and into every client-navigation payload. No tokens, no secrets, no unused fields, nothing returned twice. *(Vercel: `server-serialization`, `server-dedup-props`)*
- **Stream slow, non-critical data.** Await critical data. Return a slow promise un-awaited and render it with `<Suspense>` + `<Await>`, so it doesn't block the first byte. Docs: `how-to/suspense.md`. *(Vercel: `async-suspense-boundaries`)*
- **Search / filter / pagination state lives in the URL** (`<Form method="get">`, `useSearchParams`), parsed in the loader. Docs: `how-to/search-params.md`.
- **Loaders re-run after every action on the page.** Don't put side effects (counters, "mark as viewed", analytics) or very expensive calls in a loader without a `shouldRevalidate` story; move one-shot side effects to an action or resource route. Docs: `how-to/optimize-revalidation.md`.
- **Expected failures are responses**: `throw data("Not Found", { status: 404 })` for a missing record, rendered by a route `ErrorBoundary`. A degradable section may catch its error and return an error field so the rest of the page still renders. Docs: `how-to/error-boundary.md`, `how-to/status.md`.

### Mutations

- **Mutations go through `action`**, reached by `<Form method="post">` (navigation, redirect after) or `useFetcher` / `<fetcher.Form>` (stay on the page). Docs: `start/framework/actions.md`, `explanation/form-vs-fetcher.md`, `how-to/fetchers.md`.
- **Validate on the server, in the action.** Return `data({ errors, values }, { status: 400 })` and render it from `actionData` / `fetcher.data`. Client validation is only UX. Docs: `how-to/form-validation.md`.
- **Pending and optimistic UI** come from `useNavigation()` / `fetcher.state` / `fetcher.formData`, not hand-rolled `isLoading` state. Docs: `start/framework/pending-ui.md`.
- **Resource routes** (no default export) serve fetcher calls, downloads, webhooks and JSON for client libraries. Docs: `how-to/resource-routes.md`.
- **Progressive enhancement**: a `<Form>` should still work before hydration where practical. Docs: `explanation/progressive-enhancement.md`.

### Auth and security

- **Every `loader` and `action` is protected**: either by its own auth check, or by **server middleware** on the route or an ancestor. Server middleware runs parent → child for document requests and for `.data` requests from navigations and fetchers, so it covers child actions. A parent's **loader** does *not*: it doesn't run when a fetcher posts to a child action. "The layout loader checks auth" is therefore not protection for actions or resource routes. *(Vercel: `server-auth-actions`)* Docs: `how-to/middleware.md`, `how-to/security.md`, `explanation/sessions-and-cookies.md`.
- **Server-only code stays server-only.** Secrets, backend URLs and session tokens live in server-only modules imported only from loaders/actions/middleware. A component importing one is a build error, not something to work around.
- **Sessions in signed, `httpOnly`, `secure`, `sameSite` cookies**; never tokens in `localStorage`.
- **CSRF.** React Router has no built-in CSRF protection. Every state change is an `action` (POST/PUT/DELETE), never a `loader` (the docs warn about logout in a loader). Rely on `sameSite` cookies, and add a token or `Origin` check where the project requires it.
- **XSS.** No `dangerouslySetInnerHTML` with user or backend content unless it's sanitized. Respect the project's Content-Security-Policy if it has one; add new script, style or connect sources to it deliberately.
- **No module-level mutable request state** on the server: a module variable is shared across all users' requests. *(Vercel: `server-no-shared-module-state`)*
- **Redirect targets from user input** (query params, form fields) go through the project's safe-redirect helper, or are validated as same-origin relative paths.

### Rendering, hydration, SEO

- **Render must be deterministic between server and client.** No `Date.now()`, `Math.random()`, `window`, `localStorage` or locale/timezone-dependent formatting in render output without a hydration strategy. *(Vercel: `rendering-hydration-no-flicker`, `rendering-hydration-suppress-warning`)* Docs: `explanation/hydration.md`.
- **Browser-only libraries load in the browser only**: dynamic `import()` inside an effect or event handler, or `React.lazy` + `<Suspense>`. Use side-effect-free entry points so they don't land in the SSR bundle or the initial chunk. *(Vercel: `bundle-dynamic-imports` → this instead of `next/dynamic`; `bundle-conditional`, `bundle-defer-third-party`)*
- **Route modules are code-split automatically.** Don't import heavy, route-specific dependencies (charts, editors, SDKs) from shared modules (root, layouts, shared components), or every route pays for them. *(Vercel: `bundle-barrel-imports`, `bundle-analyzable-paths`)* Docs: `explanation/code-splitting.md`.
- **Public pages export `meta`** (title, description, Open Graph) built from `loaderData`; never use the deprecated `data` argument. Docs: `how-to/meta.md`.
- **Cacheable public routes** may export `headers` with `Cache-Control`; never cache per-user responses. Docs: `how-to/headers.md`.
- **Pre-rendered or SPA-fallback routes** (`prerender` in `react-router.config.ts`) have no request at runtime: no session, no per-user data. Docs: `how-to/pre-rendering.md`.
- **Intent prefetch** (`<Link prefetch="intent">`) for likely next navigations. *(Vercel: `bundle-preload`)*
- **Accessibility**: focus management after navigation and submit, labelled form controls, errors tied to their inputs. Docs: `how-to/accessibility.md`.
- **Localization**: if the project is localized, new copy goes into its translation files, and formatting uses its i18n helpers (which must also be hydration-safe).

### Errors and observability

- Unexpected errors reach the project's error reporting (`handleError` in `entry.server`, error boundaries) and are never swallowed silently. Docs: `how-to/error-reporting.md`.

### Types and generated code

- **Use generated route types** (`./+types/<route>`: `Route.LoaderArgs`, `Route.ActionArgs`, `Route.ComponentProps`, `Route.MetaArgs`). Never hand-edit `.react-router/types`; regenerate them with the project's typecheck/typegen script. Docs: `how-to/route-module-type-safety.md`.
- **API types come from the API contract** when the project generates them (GraphQL codegen, OpenAPI client generators, tRPC router types). Regenerate them; never hand-edit them or hand-write duplicates.

---

## 4. Topic → what to read

| The task touches… | RR docs (`node_modules/react-router/docs/`) | Vercel rules (`.claude/skills/react-best-practices/rules/<rule>.md`) |
|---|---|---|
| New/changed route, layout, URL | `start/framework/routing.md`, `start/framework/route-module.md` | — |
| Loader data | `start/framework/data-loading.md`, `how-to/suspense.md`, `explanation/server-client-execution.md` | `async-parallel`, `async-defer-await`, `async-api-routes`, `server-serialization`, `server-parallel-nested-fetching` |
| Client data (`clientLoader` / `clientAction`) | `how-to/client-data.md`, `explanation/hydration.md` | `client-localstorage-schema`, `js-cache-storage` |
| Form / mutation | `start/framework/actions.md`, `how-to/form-validation.md`, `explanation/form-vs-fetcher.md`, `how-to/fetchers.md` | `rerender-move-effect-to-event`, `rerender-functional-setstate` |
| Pending / optimistic UI | `start/framework/pending-ui.md` | `rendering-usetransition-loading`, `rerender-transitions` |
| Revalidation cost / races | `how-to/optimize-revalidation.md`, `explanation/race-conditions.md` | — |
| Auth / session / protected route | `how-to/middleware.md`, `how-to/security.md`, `explanation/sessions-and-cookies.md` | `server-auth-actions` |
| Resource route / file upload / webhook | `how-to/resource-routes.md`, `how-to/file-uploads.md`, `how-to/webhook.md` | — |
| Error states / reporting | `how-to/error-boundary.md`, `how-to/status.md`, `how-to/error-reporting.md` | — |
| SEO / meta / headers / pre-rendering | `how-to/meta.md`, `how-to/headers.md`, `how-to/pre-rendering.md` | `rendering-resource-hints` |
| Hydration-sensitive UI (dates, locale, client-only state) | `explanation/hydration.md` | `rendering-hydration-no-flicker`, `rendering-hydration-suppress-warning` |
| Heavy client-only library | `explanation/code-splitting.md` | `bundle-dynamic-imports`, `bundle-conditional`, `bundle-defer-third-party`, `bundle-barrel-imports` |
| Interactive component state / effects | — | `rerender-derived-state-no-effect`, `rerender-dependencies`, `rerender-no-inline-components`, `rerender-lazy-state-init`, `advanced-effect-event-deps` |
| Long lists / infinite scroll | `how-to/fetchers.md` | `rendering-content-visibility`, `client-passive-event-listeners`, `rerender-use-deferred-value` |
| Real-time / sockets / global listeners | — | `client-event-listeners`, `advanced-event-handler-refs`, `rerender-use-ref-transient-values` |
| Search params / filters | `how-to/search-params.md` | `rerender-use-deferred-value` |
| Navigation blocking (unsaved changes) | `how-to/navigation-blocking.md` | — |

---

## 5. Vercel rules in a React Router v8 SSR app

The `react-best-practices` skill was written for Next.js. Most rules are plain React / JS and apply unchanged. These need translating or don't apply:

| Vercel rule | In React Router v8 SSR |
|---|---|
| `async-api-routes` | Applies to `loader`, `action` and resource routes: start promises early, await late |
| `async-suspense-boundaries` | Return the un-awaited promise from the loader; render it with `<Suspense>` + `<Await>` (`how-to/suspense.md`) |
| `async-dependencies` (`better-all`) | Don't add the library. Chain dependent calls inside one `Promise.all` entry (`a.then(b)`) |
| `bundle-dynamic-imports` (`next/dynamic`) | Route modules are already split. Inside a route, use `React.lazy` + `<Suspense>` or dynamic `import()` in an effect/handler |
| `server-auth-actions` (Server Actions) | Every `action` / `loader` / resource route is protected by its own check or by ancestor server middleware (§3) |
| `server-cache-react` (`React.cache`) | No RSC request scope. Dedupe through parent loader data (`useRouteLoaderData`), middleware + `context`, or by passing results down. Don't call the same backend query twice in one request |
| `server-cache-lru` | Only for data that is identical for all users (public config, reference lists). Never cache per-user or auth-dependent responses across requests |
| `server-dedup-props`, `server-serialization` (RSC props) | Read as "loader return payload": minimal, no duplicates, no secrets |
| `server-parallel-fetching` (component composition) | Nested route loaders run in parallel by design; split data by route, and use `Promise.all` within a loader |
| `server-after-nonblocking` (`after()`) | No equivalent. Don't make a loader's response wait on non-critical side effects. Move them to an action or resource route triggered after mount, guarded with `shouldRevalidate` |
| `server-hoist-static-io` | Applies: read static files and config once at module level in server-only modules, not per request |
| `client-swr-dedup` (SWR) | Don't add SWR or React Query for route data; loaders + revalidation are the cache. Use `useFetcher` (with a `key` to share state) for in-page loads |
| `client-localstorage-schema`, `js-cache-storage` | Apply, but only in effects / handlers / `clientLoader`. `localStorage` doesn't exist during SSR, and reading it in render breaks hydration |
| `rendering-activity` | Applies (React 19.2 `<Activity>`), client-side only |

Every other rule applies as written.
