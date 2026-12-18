---
title: direct-upload-gaps — implementation checklist
version: 2.0.0
updated: 2026-12-03
task: direct-upload-gaps
branch: feat/direct-upload-gaps
base: feat/direct-upload-gaps@6f94eaa
inputs:
  - prompt@2026-12-03
  - docs/tasks/direct-upload-gaps/001_dfa_direct_upload_gaps.md@sha256:dc2b6f0a7595
---

## Task description

> /implement docs/tasks/direct-upload-gaps/001_dfa_direct_upload_gaps.md

## Inputs

| File | Location | Pin |
|---|---|---|
| DFA (is the design) | docs/tasks/direct-upload-gaps/001_dfa_direct_upload_gaps.md (tracked) | sha256:dc2b6f0a7595 |

## Context loaded

| Item | Status / detail |
|---|---|
| House rules | CLAUDE.md; braces on every `if`, blank line before `return`; semantic tokens; `cn()`; enums for field names |
| Stack | React Router 8.0.0 Framework Mode · ssr: true · app dir: app · React 19.2 · GraphQL via graphql-request · Tailwind v4 · tests: none |
| Commands | npm · typecheck: `npm run typecheck` · build: `npm run build` · format: prettier (`npm run format`, run on changed files only) · lint: none · codegen: n/a (no .graphql change) |
| Precedents | `ImageUploadField.tsx` + `ChatWindow.tsx` (inline presign+PUT), `uploads.presign.tsx`, `useDebouncedValue.ts` (hook style), `Button` |
| API contract source | schema.graphql; `GenerateUploadUrlInput` has no size field → BR1 (flagged) |
| Cross-cutting | `UploadFormField` enum, `upload-constraints.ts`, `.local/s3-upload.md` (gitignored), CLAUDE.md S3 paragraph |
| Best-practice rules | react-router skill/practices file: browser APIs only in handlers/effects, `.server` split kept |

## Decisions & clarifications

- 2026-12-03 — Q: task name → A: `direct-upload-gaps`. Branch: reused existing `feat/direct-upload-gaps` (already checked out, only the DFA staged).
- DFA decisions D1–D5 already made by the user; D6/D7 confirmed at the Step 4 gate (see below).

## Acceptance criteria

- [x] AC1 — The user sees a real progress bar while a file uploads.
- [x] AC2 — The user can cancel an upload; leaving the page or switching chat room aborts it too.
- [x] AC3 — Transient failures auto-retry; any failure can be retried with one click without re-picking.
- [x] AC4 — The presign action rejects files over the limit for their purpose before a URL is issued.

## Backend requirements

- BR1 — `GenerateUploadUrlInput` accepts optional `sizeBytes`, PUT URL bound to it — flagged — frontend proceeds by validating in the RR action only (DFA D2).

## Assumptions

none beyond the DFA.

## Steps

- [x] Step 1 — name confirmed, branch reused, inputs registered, checklist opened
- [x] Step 2 — context gathered, ACs extracted, backend contract checked
- [x] Step 3 — house rules + practices loaded
- [x] Step 4 — design approved 2026-12-03 (DFA @sha256:dc2b6f0a7595; D6, D7 confirmed)
- [x] Step 5 — plan: (1) enum + constraints + presign action (2) upload-file.ts (3) use-file-upload.ts (4) UploadProgress.tsx (5) ImageUploadField (6) ChatWindow (7) docs
- [x] Step 6 — implementation: all 7 plan steps done, typecheck green after each batch
- [x] Step 7 — validation green (see table)
- [x] Step 8 — impact_summary.md + be_handoff.md written
- [x] Step 9 — hand-back, commit decision asked

## Validation

| Check | Result |
|---|---|
| Format (changed files) | PASS (prettier, no changes) |
| Lint | N/A — no linter |
| Types (typegen + tsc) | PASS |
| Build | PASS |
| API codegen drift | N/A — no .graphql change |
| Existing tests | N/A — no test suite |
| Runtime (SSR smoke) | NOT RUN — no browser/backend session; upload flows need a manual check |
| Acceptance cross-check | AC1 UploadProgress; AC2 useFileUpload cancel/unmount abort, handleCancel; AC3 uploadFile retry + Retry button; AC4 uploads.presign action |
| Best-practices self-review | PASS — browser APIs only in handlers/effects, braces/blank-line rules followed |
| Cross-cutting sync | CLAUDE.md and .local/s3-upload.md updated |
| Design conformance | none (hook file kept as use-file-upload.ts per DFA, though other hooks are camelCase) |

## Commit

not committed — user chose to review first (2026-12-03)

## Follow-ups

none yet
