---
title: <name> — design
version: 1.0.0
updated: <YYYY-MM-DD>
status: draft | approved
inputs:
  - prompt@<YYYY-MM-DD>
  - <path/to/input.md>@sha256:<12 chars>
---

# <Name> — design

## 1. Summary

<3–5 lines: what is being built, for whom, and why.>

## 2. Acceptance criteria

| ID | Criterion | Source |
|---|---|---|
| AC1 | "<verbatim>" | <input file / prompt / DERIVED> |

## 3. Modules & files

| Module | File | Layer | Change | AC |
|---|---|---|---|---|
| <route> (new) | `<app dir>/routes/<file>.tsx` | page route / resource route / layout | create | AC1 |
| <operation> | `<where the project keeps API operations>` | API operation / client module | update | AC1 |
| <wrapper> | `<server-only API wrapper module>` | server wrapper | update | AC1 |
| <component> | `<components dir>/<Component>.tsx` | component / hook | create | AC2 |

<!-- Layers as this project names them (see CLAUDE.md): route config, URL helpers, middleware, page route, resource route, layout, API operation / fragment / client, server wrapper, domain types, enums / constants, component, hook, client-only helper, styling, translations, env var. -->

## 4. Routes & data flow

| URL | Route module | Kind | Protection | Exports |
|---|---|---|---|---|
| | | page / resource / layout | public / optional user / own check / ancestor middleware | `loader`, `action`, `meta`, `ErrorBoundary`, `shouldRevalidate`, `middleware`, `clientLoader` |

Per route:

- **Loader:** <inputs (params, search params, session, context) · API calls (parallel? streamed?) · exact return shape>
- **Action:** <form fields · server validation · success (redirect target / data) · error shape>
- **Revalidation:** <default / `shouldRevalidate` because …>
- **Navigation:** <links / redirects (via URL helpers if the project has them) · `<Form>` vs `useFetcher` and why>
- **Client-only data:** <none / what, why it can't come from a loader, `clientLoader` + `HydrateFallback`?>

## 5. Contract

### API operations consumed

API contract source: <GraphQL schema snapshot / OpenAPI spec / tRPC router types / documented endpoints — path or URL>

| Operation / endpoint | Kind | Defined in | Server wrapper | Fields relied on | In contract source? |
|---|---|---|---|---|---|
| | query / mutation / subscription / GET / POST / procedure | | | | yes / NO → BR# |

### Route contract (URLs, forms, resource routes)

| URL / method | Called by | Input (params / form fields) | Output (loader data / action data / redirect) | Errors |
|---|---|---|---|---|

### Environment variables

| Var | Server-only? | Required | Purpose | Example |
|---|---|---|---|---|

## 6. Backend requirements

`none — everything exists in <contract source>` | the table below. Frontend perspective only: the contract and how the UI uses it, not how the backend implements it. Source of `be_handoff.md`.

| # | Kind | Contract the frontend needs | How the UI uses it | Errors the UI distinguishes | Needed for | Status |
|---|---|---|---|---|---|---|
| BR1 | field / operation / endpoint / event / enum value | | | | AC# | missing / snapshot stale / agreed |

**How the frontend proceeds until it lands:** <wait / mock / feature flag / descope — decided by the user on YYYY-MM-DD>

## 7. UI states & components

| View / component | Pending | Empty | Error | Success / optimistic | Notes (a11y, reused components, styling, copy / i18n) |
|---|---|---|---|---|---|

## 8. SSR, hydration, security & bundle

- **Hydration risks:** <dates / locale / random ids / browser APIs, and how each is handled · none>
- **SEO:** <`meta` for public pages · status codes · n/a for protected pages>
- **Security:** <protection per route · CSRF · XSS (`dangerouslySetInnerHTML`?) · CSP changes · redirect sanitizing>
- **Bundle:** <new dependencies, which route pulls them in, lazy-loading plan · none>
- **Caching / pre-rendering:** <`headers` for public cacheable routes · `prerender` entries · none>

## 9. Flows

<Numbered steps or a Mermaid sequence diagram for every non-trivial flow: SSR request, fetcher / form submission, redirects, async confirmations (webhooks, sockets), failure paths.>

## 10. Cross-cutting sync

- [ ] <API client / types regenerated (codegen, OpenAPI generator) after contract or operation changes>
- [ ] <route types regenerated (typecheck / typegen)>
- [ ] <route registered in the route config (+ URL helper)>
- [ ] <domain types / enums / constants>
- [ ] <translations, if localized>
- [ ] <styling tokens / global styles, registered where the project requires>
- [ ] <`.env.example`>
- [ ] <`CLAUDE.md` / architecture doc section>

## 11. Best practices applied / overridden

| Rule (source: react-router / Vercel / house rule) | How it shapes this design |
|---|---|
| | |

**House-rule overrides:** <generic rule → repo convention that wins, and why>

## 12. Risks & open questions

- <risk / question — owner>

## 13. Assumptions

- <decision made where inputs were silent — needs confirmation at the gate>
