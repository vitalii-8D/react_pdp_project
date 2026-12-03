# DFA - Design first approach (React Router v8 SSR frontend)

## DFA blueprint

1. **Feature description**
    1. **1.1 Why?**
    1. **1.2 Goal**
    1. **1.3 Challenges / Risks**
1. **Non-functional requirements**
1. **Sequence diagram**
1. **Routes & data flow**
1. **API operations consumed**
1. **Backend requirements**
1. **UI states & components**
1. **SSR, SEO, hydration & bundle**
1. **Actions**
1. **Best practices applied / overridden**
1. **C4 diagrams** (only when the architecture changes)
1. **Verification scenarios**
1. **Impact summary**

Header of the produced file (before section 1):

```markdown
# <Feature title>

- Date: <YYYY-MM-DD>
- Source: <prompt | file path | URL | issue reference>
```

Write `n/a — <reason>` for a section that doesn't apply rather than deleting it, so the reader knows it was considered.

### 1. Feature description

#### 1.1. Why?

The business reason for the feature. What problem does it solve, for whom? Keep it short.

#### 1.2. Goal

The expected result, from the user's point of view: what they can do after this ships. Keep it short.

#### 1.3. Challenges / Risks

Possible blockers, risks and challenges: backend gaps, async behaviour (webhooks, sockets), auth edge cases, hydration-sensitive UI, heavy dependencies.

### 2. Non-functional requirements

Only what makes sense for this feature. Typical frontend topics:

- **Performance:** no new request waterfalls in loaders; no heavy dependency in shared bundles; slow data streamed rather than blocking.
- **Security:** which routes and actions are protected and how (own check / middleware); no secrets in loader payloads or client bundles; redirect targets sanitized; CSRF / XSS considerations.
- **SEO / sharing:** public pages and their `meta` / Open Graph tags.
- **Accessibility:** keyboard flow, focus, labelled controls, error announcements.
- **Resilience:** what still renders when the backend fails part of the page.

The default assumption is that the feature doesn't change the non-functional requirements. Don't make the app slower or less secure in general.

### 3. Sequence diagram

The flow across Browser → React Router server (loader / action) → backend API (and any third party). Use [Mermaid sequenceDiagram](https://mermaid.js.org/syntax/sequenceDiagram.html). Show the SSR request, the client navigation or fetcher call, and async confirmations. Write as many diagrams as needed.

Example:

```mermaid
sequenceDiagram
    actor U as User
    participant B as Browser
    participant S as RR server (route module)
    participant API as Backend API
    U->>B: open /orders/42
    B->>S: GET /orders/42 (SSR)
    S->>S: auth check (middleware / loader)
    par
        S->>API: get order 42
    and
        S->>API: get order 42 timeline
    end
    API-->>S: order, timeline
    S-->>B: HTML + serialized loaderData
    U->>B: click "Confirm"
    B->>S: POST /orders/42/confirm (fetcher → action)
    S->>API: confirm order 42
    API-->>S: Order
    S-->>B: action data → loaders revalidate
```

### 4. Routes & data flow

One row per route module added or changed, as the project registers it (`routes.ts` in the app directory, or its file-route convention). File names below are examples; follow the project's naming convention.

| URL | Route module | Kind | Auth level | Exports | Notes |
|---|---|---|---|---|---|
| `/orders/:orderId` | `routes/orders.$orderId.tsx` | page (nested in app layout) | protected / optional user / public | `loader`, `meta`, `ErrorBoundary` | |
| `/orders/:orderId/confirm` | `routes/orders.$orderId.confirm.tsx` | resource route (fetcher target) | protected | `action` | |

Then, per route:

- **Loader:** what it reads (params, search params, session), which calls it makes, which run in parallel, what is awaited vs streamed, and the exact shape it returns (only what the UI renders).
- **Action:** the form fields it reads (by the project's form-field constants), server-side validation, the success result (redirect target or returned data), and the error shape (`data({ error | errors }, { status })`).
- **Revalidation:** does any loader on the page do expensive work or side effects that need `shouldRevalidate`?
- **Navigation:** new links and redirects, built through the project's URL helpers; `<Form>` vs `useFetcher` choice and why.
- **Client-only data** (sockets, browser APIs, direct uploads): why it can't come from a loader.

### 5. API operations consumed

How the frontend talks to the backend, in the project's API style: GraphQL operations and fragments, REST endpoints, tRPC procedures, or another client. List them where the project keeps them (operation documents, API client modules, server wrappers).

#### New

- GraphQL: `query OrderDetails($id: ID!)` using fragment `OrderFields`, plus a server wrapper `getOrder(id)` in the project's API layer
- REST: `GET /orders/:id` → `Order`, plus a server wrapper `getOrder(id)`

#### Changed

- `OrderFields` / the `Order` response type: now also reads `confirmedAt`

#### Removed

- …

For each operation: the fields / properties it relies on, and whether each exists in the **API contract source** (GraphQL schema snapshot, OpenAPI spec, tRPC router types, or the backend's documented contract). Anything that doesn't exist goes to §6.

Note any client or type generation step the change requires (GraphQL codegen, OpenAPI generator), and route-type regeneration.

### 6. Backend requirements

What the frontend needs from the API that the API doesn't provide today. `none — everything exists in <contract source>` is a valid and common answer.

Write them **from the frontend's perspective only**: the contract the UI needs and how it uses the data. Don't prescribe how the backend implements it (database, services, jobs); that's the backend team's design.

| # | Kind | Contract the frontend needs | Needed for | Status |
|---|---|---|---|---|
| BR1 | field / operation / endpoint / event / enum value | `Order.confirmedAt: DateTime` (nullable) | AC2, order page | missing / exists in backend, contract snapshot stale / agreed |

For each requirement: the request and response shape the frontend will send and expect (GraphQL SDL, or an HTTP method + path + JSON example), how the UI uses the data, who calls it from the UI's point of view (anonymous / logged-in / role), the error cases the UI must distinguish, and async expectations (e.g. "status may stay PENDING; the UI re-fetches on return").

**Decision:** how the frontend proceeds until it lands: wait / build against a mock or feature flag / descope. The user decides.

This section is the source of the `be_handoff.md` the `implement` skill writes.

### 7. UI states & components

- **Components:** new and changed components, with their props. Data arrives as props from the route (or from a fetcher the component owns), not from the API client directly. Name the existing shared components reused (per the project's `CLAUDE.md`) before proposing new ones; new style variants follow the project's existing pattern.
- **States** for every view: loading / pending (navigation or fetcher), empty, error (route `ErrorBoundary` vs inline degraded section), success, optimistic.
- **Forms:** fields, client-side hints vs server-side validation, disabled/submitting state.
- **Accessibility:** focus after submit/navigation, labels, error association.
- **Styling:** follow the project's styling conventions (design tokens, utility classes, CSS modules, …); name any new token or global style here.
- **Copy / i18n:** new user-facing text, and translation keys if the project is localized.

### 8. SSR, SEO, hydration & bundle

- **SSR:** what renders on the server; anything that is client-only and how it is deferred.
- **Hydration risks:** dates, locale formatting, random IDs, `window` / `localStorage`, and how each is handled.
- **SEO / sharing:** `meta` export for public pages (title, description, Open Graph), status codes (404 for missing records).
- **Bundle:** new dependencies, which route(s) pull them in, and how heavy client-only libraries are lazy-loaded.
- **Caching:** `headers` / `Cache-Control` for public cacheable routes; none for per-user pages.

### 9. Actions

The exact work to do, in implementation order: which code units are created or changed. The more detailed the better. Example:

> - Add the order-details and confirm-order operations to the API layer (operation documents / client module); regenerate API types
> - Add `getOrder` / `confirmOrder` server wrappers
> - Register `orders/:orderId` and `orders/:orderId/confirm` in the route config; add URL helpers if the project has them
> - Create the order page route module
>   - `loader`: auth check (or covered by middleware), fetch order + timeline in parallel, return `{ order, timeline }`
>   - `meta` from `loaderData`; `ErrorBoundary` for 404
> - Create the confirm resource route with a protected `action`
> - Create `OrderConfirmButton` (fetcher, pending state, inline error)

This must make sense to a developer who has never seen the feature.

### 10. Best practices applied / overridden

The rules from the loaded best-practice sources (see `.claude/instructions/react-router-ssr-practices.md`) that shape this design, and every house-rule override:

| Rule (source) | How it shapes this design |
|---|---|
| `async-parallel` (Vercel) | order + timeline fetched with `Promise.all` in the loader |
| Every action protected by its own check or ancestor middleware (RR docs) | confirm action is under the auth middleware's route |

**Overrides:** <generic rule → repo convention that wins, and why>

### 11. C4 diagrams

Only if the architecture changes: a new external system (third-party SDK, socket server, storage), a new backend dependency, a new rendering strategy. Use the [C4 model](https://c4model.com) in Mermaid C4 or PlantUML, kept next to the DFA (`.mmd` / `.puml`). Otherwise: `n/a — no architectural change`.

### 12. Verification scenarios

How to prove the feature works: manual / QA scenarios, plus which existing automated tests cover the touched code (if the project has a test runner). New tests are planned only if the user asks for them.

| # | Scenario | Route / steps | Expected |
|---|---|---|---|
| V1 | Happy path | … | … |
| V2 | Server validation error | … | inline error, entered values kept |
| V3 | Anonymous user | open protected URL | redirect to login with return path |
| V4 | Backend error / missing record | … | `ErrorBoundary` / 404 / degraded section |
| V5 | SSR + hydration | hard reload the page | no hydration warnings, same markup |

Cover the happy path, validation errors, authorization, empty / error states, and SSR (hard reload) as well as client navigation.

### 13. Impact summary

**Which modules are impacted by this change.** One row per impacted module. Name modules exactly; "various components updated" is unusable.

| Module | Change | Notes |
| --- | --- | --- |
| route config | two new routes | contract: new URLs |
| order page route module | new page | owner of the change |
| `OrderFields` fragment / `Order` client type | gains `confirmedAt` | every operation using it now reads it |
| `OrderCard` component | renders `confirmedAt`; behaviour otherwise unchanged | only touched |
| Backend (`Order.confirmedAt`) | BR1 | backend requirement, see §6 |

Include modules you only **touch** (shared API fragments / types, layouts, shared components), not only the ones you own. Their other consumers are the likeliest regression.

---

_P.S. If the feature needs more sections, add them, e.g. a **0. Glossary**, or **14. Additional information** for anything not covered above._
