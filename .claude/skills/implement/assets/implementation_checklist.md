---
title: <name> — implementation checklist
version: 1.0.0
updated: <YYYY-MM-DD>
task: <name>
branch: feature/<name>
base: <base-branch>@<short-sha>
inputs:
  - prompt@<YYYY-MM-DD>
  - <path/to/input.md>@sha256:<12 chars>
---

## Task description

> <the user's task description, quoted verbatim>

## Inputs

| File | Location | Pin |
|---|---|---|
| PENDING — Step 1c not yet run | | |

## Context loaded

PENDING — Step 2 not yet run

<!-- Filled in Step 2/3, e.g.
| Item | Status / detail |
|---|---|
| House rules | CLAUDE.md, <architecture doc it points to>, package.json scripts, formatter / linter config |
| Stack | React Router <version> Framework Mode · ssr: <true/false> · app dir: <path> · React <version> · API: <GraphQL / REST / tRPC> via <client> · styling: <…> · tests: <runner / none> |
| Commands | package manager: <npm / pnpm / yarn / bun> · typecheck: <script> · build: <script> · format: <Prettier / Biome / none> · lint: <script / none> · API codegen: <script / n/a> · tests: <script / none> |
| Precedents | <a route module of the same kind>, <a fetcher form / resource route>, <an API wrapper>, <a shared component> |
| API contract source | <GraphQL schema / OpenAPI spec / tRPC types / docs — path> — all needed fields present / gaps → BR# |
| Cross-cutting | <API codegen, typegen, route config, URL helpers, enums, translations, styling, CLAUDE.md> |
| Best-practice rules | react-router skill (<docs read>) · react-best-practices (<rules read>) · .claude/instructions/react-router-ssr-practices.md |
-->

## Decisions & clarifications

PENDING — Step 2 not yet run

<!-- - <YYYY-MM-DD> — Q: <question> → A: <user's answer>
     - <YYYY-MM-DD> — design@1.1.0 approved -->

## Acceptance criteria

PENDING — Step 2 not yet run

<!-- - [ ] AC1 — "<verbatim from input>"   (or mark the section `DERIVED — confirm` until Step 4 approval) -->

## Backend requirements

PENDING — Step 2 not yet run

<!-- none | - BR1 — <contract the frontend needs> — missing / snapshot stale / agreed — frontend proceeds by: wait / mock / descope -->

## Assumptions

PENDING

## Steps

- [ ] Step 1 — name confirmed, branch created, inputs registered, checklist opened
- [ ] Step 2 — context gathered, ACs extracted, backend contract checked, clarifications asked
- [ ] Step 3 — react-router + react-best-practices + house rules loaded
- [ ] Step 4 — design approved (existing DFA reused, or design.md written)
- [ ] Step 5 — plan expanded below
- [ ] Step 6 — implementation (expanded in Step 5)
- [ ] Step 7 — validation green (incl. design conformance)
- [ ] Step 8 — impact_summary.md + be_handoff.md written
- [ ] Step 9 — hand-back, commit decision asked

## Validation

| Check | Result |
|---|---|
| Format (changed files) | PENDING |
| Lint | PENDING |
| Types (typegen + tsc) | PENDING |
| Build | PENDING |
| API codegen drift | PENDING |
| Existing tests (asked: yes / no) | PENDING |
| Runtime (SSR smoke) | PENDING |
| Acceptance cross-check | PENDING |
| Best-practices self-review | PENDING |
| Cross-cutting sync | PENDING |
| Design conformance (vs DFA / design.md) | PENDING |

## Commit

PENDING — asked at Step 9 (nothing is committed before the user has reviewed the work)

## Follow-ups

none yet
