---
title: direct-upload-gaps — impact summary
version: 1.0.0
updated: 2026-12-03
inputs:
  - docs/tasks/direct-upload-gaps/001_dfa_direct_upload_gaps.md@sha256:dc2b6f0a7595
  - feat/direct-upload-gaps (base feat/direct-upload-gaps@6f94eaa; uncommitted)
---

# Direct upload gaps — impact summary

Actual impact, built from the final working-tree diff against `6f94eaa` (10 files).

## Impacted modules

| Module | Change | AC |
|---|---|---|
| `app/lib/upload-file.ts` | new: `uploadFile` (presign, XHR PUT with progress, retry policy, abort) | AC1, AC2, AC3 |
| `app/hooks/use-file-upload.ts` | new: `useFileUpload` state machine, aborts on unmount | AC2, AC3 |
| `app/components/UploadProgress.tsx` | new: progressbar, Cancel, Retry, aria-live status | AC1, AC2, AC3 |
| `app/components/ImageUploadField.tsx` | inline upload replaced by hook; preview derived from state | AC1–AC3 |
| `app/components/ChatWindow.tsx` | inline upload replaced by hook | AC1–AC3 |
| `app/routes/uploads/uploads.presign.tsx` | validates `sizeBytes` (integer, > 0, <= per-purpose max) | AC4 |
| `app/lib/upload-constraints.ts` | `maxUploadSizeForPurpose` | AC4 |
| `app/enums/upload-form-field.enum.ts` | `SizeBytes` | AC4 |
| `CLAUDE.md`, `.local/s3-upload.md` (gitignored) | docs | n/a |

## Routes

| URL | Route module | Added / changed / removed | Protection |
|---|---|---|---|
| `/uploads/presign` | `routes/uploads/uploads.presign.tsx` | changed (action requires `sizeBytes`) | `requireTokenFromContext` (unchanged) |

## API operations

| Defined in | Operation | Added / changed / removed | Other consumers affected |
|---|---|---|---|
| `generateUploadUrl` | unchanged; `sizeBytes` not forwarded | none | none |

## Backend requirements

see `be_handoff.md` — BR1 (flagged, not blocking)

## Configuration

none

## Dependencies & bundle

none; one shared helper replaces two copies. `uploads.presign.tsx` now imports `formatFileSize` from `ChatMessageBubble.tsx` (client-safe, no server code).

## Breaking changes

`/uploads/presign` now returns 400 when `sizeBytes` is missing. All callers are in this repo and send it.

## What to regress manually

No new automated tests; the repo has no test suite. Check by hand on hard reload and client navigation:

1. Post form: upload a 2 MB PNG; the bar goes 0 to 100 %, preview shows, saving stores the image.
2. Cancel at about 50 %: no error, previous image restored, same file can be picked again.
3. DevTools offline mid-upload: "retrying (2/3)", then error + Retry; online + Retry succeeds without re-picking.
4. Chat: 20 MB file, switch room mid-upload: request aborted, no stale chip or error; Send disabled while uploading, enabled after cancel with draft kept.
5. Profile avatar upload and an over-5 MB / wrong-type image still rejected before any request.
6. `POST /uploads/presign` by hand with `sizeBytes` = 0, `abc`, missing, oversize: 400 each.

## Deviations from design

| Planned (design) | Built (diff) | Why | Resolution |
|---|---|---|---|
| none | | | |
