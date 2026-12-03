---
title: <name> — impact summary
version: 1.0.0
updated: <YYYY-MM-DD>
inputs:
  - <design.md@x.y.z | path/to/NNN_dfa_<feature>.md@sha256:<12 chars>>
  - feature/<name> (base <base>@<short-sha>; <uncommitted | task commit>)
---

# <Name> — impact summary

Planned impact = the DFA's *Impact summary* (or `design.md`); this file is the **actual** impact. Built from the final diff against `<base>` (<n> files, +<a>/−<d>).

## Impacted modules

| Module | Change | AC |
|---|---|---|
| | | |

## Routes

| URL | Route module | Added / changed / removed | Protection |
|---|---|---|---|
| | | | |

## API operations

| Defined in | Operation / endpoint / fragment | Added / changed / removed | Other consumers affected |
|---|---|---|---|
| | | | |

## Backend requirements

none | see `be_handoff.md` — <BR1, BR2 … with status>

## Configuration

| Env var | Server-only? | Required | Notes |
|---|---|---|---|

## Dependencies & bundle

none | <package — version — which route loads it — lazy-loaded?>

## Breaking changes

none | <changed URL, removed route, changed shared component props — and what a caller must do>

## What to regress manually

No new automated tests were written for this task. Existing tests: <PASS (n run) / failures fixed / not run — user declined / no test suite>. Check these flows by hand, both on a **hard reload** (SSR + hydration, watch the console for hydration warnings) and on **client navigation**:

1. <flow — URL, steps, expected result>
2. <validation failure — expected inline error, entered values kept>
3. <anonymous / unauthorized user — expected redirect or 403>
4. <backend error / missing record — expected ErrorBoundary / degraded section>
5. <other pages using a touched shared fragment / component — still render>

## Deviations from design

Result of the design-conformance check (DFA or `design.md` vs the final diff).

| Planned (design) | Built (diff) | Why | Resolution |
|---|---|---|---|
| none | | | |

Resolution: `design updated` / `code changed` / `accepted — documented here`.
