---
title: <name> — backend handoff
version: 1.0.0
updated: <YYYY-MM-DD>
inputs:
  - <design.md@x.y.z | path/to/NNN_dfa_<feature>.md@sha256:<12 chars>>
  - feature/<name> (base <base>@<short-sha>; <uncommitted | task commit>)
  - <API contract source path or URL>@sha256:<12 chars>
---

# <Name> — backend handoff

For the backend team. It describes, **from the frontend's perspective**, what this feature needs from the API and how the frontend uses it. It defines the contract and the usage, not the backend implementation: how the backend stores or computes the data (database, services, jobs) is the backend team's design.

<One paragraph: the user-facing feature, and what the frontend needs from the API for it to work. If nothing new: "No backend changes required. The frontend uses only existing API operations; they are listed below so the backend can see what this feature depends on.">

## Status

| # | Need | Status | Frontend meanwhile |
|---|---|---|---|
| BR1 | `Order.confirmedAt` | missing / contract snapshot stale / agreed / delivered | waits / uses a mock / hidden behind a flag / descoped |

## What the frontend needs

### BR1 — <short name>

**User flow:** <what the user does and sees that requires this; AC#>

**Contract the frontend expects** (in the API's style; this is a proposal the backend may refine, as long as the UI's needs below are met):

```graphql
type Order {
  confirmedAt: DateTime   # null until the order is confirmed
}

type Mutation {
  confirmOrder(id: ID!): Order!
}
```

<!-- REST equivalent: method + path, request body and response JSON examples. Socket / subscription: event name, payload, when it's expected. -->

**How the UI uses it:** <e.g. "shows 'Confirmed on <date>' on the order page; hides the Confirm button when set"; which fields are displayed, filtered or sorted on; expected list sizes / pagination>

**Who calls it** (from the UI's point of view): <anonymous visitors / any logged-in user / the order's owner / a role>. The frontend sends <credentials as the project does, e.g. bearer token from the session>.

**Errors the UI distinguishes:**

| Situation | What the UI needs to tell it apart (code / status / message) | UI does |
|---|---|---|
| order doesn't exist | | shows 404 page |
| user not allowed | | shows "not allowed" |
| order can't be confirmed in its current state | | inline error with the reason |

**Timing expectations:** <anything the UI must not assume happens synchronously, and how the UI copes: "status may stay PENDING after the redirect; the page shows a pending state and re-fetches on return">

<!-- Repeat per requirement. -->

## Operations the frontend sends

Every API call this feature makes (new ones, and existing ones whose selection or parameters changed), copied from the final code, so the backend can try them as-is.

### <OperationName or METHOD /path>

Called from: `<route module>` `<loader | action>`, when <page load / user action>.

```graphql
query OrderDetails($id: ID!) {
  order(id: $id) {
    id
    status
    confirmedAt
  }
}
```

Variables / request body:

```json
{ "id": "42" }
```

Response the UI expects:

```json
{ "data": { "order": { "id": "42", "status": "CONFIRMED", "confirmedAt": "2026-12-03T10:00:00.000Z" } } }
```

<!-- Repeat per operation. -->

## Enums & statuses the UI relies on

| Enum | Value | How the UI uses it |
|---|---|---|

## URLs the frontend hosts

Pages the backend may redirect to or link to (third-party checkout returns, email links, OAuth callbacks).

| URL | Reached when | Query params expected |
|---|---|---|

## Configuration both sides must agree on

| Item | Frontend value / env var | Backend must match |
|---|---|---|
