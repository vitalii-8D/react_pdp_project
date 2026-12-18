---
title: direct-upload-gaps — backend handoff
version: 1.0.0
updated: 2026-12-03
inputs:
  - docs/tasks/direct-upload-gaps/001_dfa_direct_upload_gaps.md@sha256:dc2b6f0a7595
  - feat/direct-upload-gaps (base feat/direct-upload-gaps@6f94eaa; uncommitted)
---

# Direct upload gaps — backend handoff

No backend change is required for this feature to work. One optional hardening request (BR1) is listed below.

## Status

| # | Need | Status | Frontend meanwhile |
|---|---|---|---|
| BR1 | Size bound on the presigned PUT | flagged | validates `sizeBytes` in its own presign action (client-reported) |

## What the frontend needs

### BR1 — size-bound upload URL

**User flow:** a user uploads a post image, avatar or chat attachment (AC4).

**Contract the frontend expects** (proposal):

```graphql
input GenerateUploadUrlInput {
  contentType: String!
  fileName: String!
  purpose: UploadPurpose!
  sizeBytes: Int   # optional; the returned PUT URL is bound to it (signed Content-Length or presigned POST content-length-range)
}
```

**How the UI uses it:** it would send the picked file's size so storage itself rejects an oversize object. Today the oversize check only happens at attach time (`verifyUploadedObject`), after the object is in S3.

**Errors the UI distinguishes:** `FILE_TOO_LARGE` (400), shown as-is and not retried, vs other validation errors.

**Timing:** none.

## Operations the frontend sends

### generateUploadUrl

Called from: `routes/uploads/uploads.presign.tsx` `action`, before every upload attempt (a retry requests a fresh URL, so presign must be safe to call repeatedly).

Variables: `{ "input": { "purpose": "POST_IMAGE", "fileName": "a.png", "contentType": "image/png" } }`

The S3 PUT must keep `Content-Type` equal to the presigned `contentType`; an expired URL is expected to answer 403.

## Enums & statuses the UI relies on

| Enum | Value | How the UI uses it |
|---|---|---|
| UploadPurpose | POST_IMAGE, USER_AVATAR (5 MB), CHAT_ATTACHMENT (25 MB) | picks the size limit |

## URLs the frontend hosts

none

## Configuration both sides must agree on

| Item | Frontend value / env var | Backend must match |
|---|---|---|
| Size limits | 5 MB images, 25 MB chat (`upload-constraints.ts`) | `storage/constants/common.ts` |
| Bucket CORS | browser PUT with `Content-Type` header | must keep allowing it |
