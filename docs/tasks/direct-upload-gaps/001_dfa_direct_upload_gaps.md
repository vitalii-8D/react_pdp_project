# Direct upload gaps: size check, progress, retry, cancel

- Date: 2026-12-03
- Source: prompt (gap analysis of the "Frontend Direct attachments upload" topic against the current code)
- Task name: `direct-upload-gaps`

## 1. Feature description

### 1.1. Why?

Direct upload (presign → PUT to S3 → attach key to a record) already works for post images, avatars and chat attachments. The remaining gaps are UX and robustness gaps: the user sees only "Uploading…", cannot cancel, must re-pick the file after any failure, and size is checked only in the browser. The presign + PUT code is also duplicated in `ImageUploadField.tsx` and `ChatWindow.tsx`.

### 1.2. Goal

- The user sees a real progress bar while a file uploads.
- The user can cancel an upload. Leaving the page or switching chat room aborts it too.
- A transient failure (network drop, 5xx) is retried automatically, and any failure can be retried with one click without re-picking the file.
- The presign action rejects files over the limit for their purpose before a URL is issued.

### 1.3. Challenges / Risks

- `fetch` has no upload progress, so the PUT moves to `XMLHttpRequest`.
- The backend presign input has no size field (`GenerateUploadUrlInput` = `contentType`, `fileName`, `purpose`). A size check in the RR action is client-reported and is not a security boundary. The real guard today is the backend's `verifyUploadedObject` (HEAD, `storage.service.ts:50`). It runs **when the key is attached** (post image, avatar, chat message), not at upload time, so an oversize object can already sit in S3 and is only rejected at attach. The backend constants are even commented "advisory (client-enforced)". See BR1.
- A retry must request a **fresh presigned URL**, because the old one may have expired. Presign is idempotent from the user's view, but each attempt creates a new object key.
- Every attempt, retry and cancel can leave an orphan object in S3 (new key per presign, never attached). Cleanup is a backend or bucket-lifecycle concern, out of scope here, but worth knowing.
- Chat attachments accept any file type and fall back to `application/octet-stream` when `file.type` is empty. The helper must send that same value as both the presign `contentType` and the PUT `Content-Type`, or S3 rejects the signature.
- Cancel or retry races: a late `onload` or a stale progress event must not update state after cancel or unmount.
- S3 errors on PUT are XML and do not carry the app's `{ error }` shape. Retryability has to be decided from the HTTP status.

## 2. Non-functional requirements

- **Performance:** no new dependency. One shared helper replaces two copies of the same code. Progress updates are throttled (one state update per whole percent) so a large chat file does not re-render the window continuously.
- **Security:** the JWT still never reaches the browser. Presign stays behind `requireTokenFromContext`. The action validates `sizeBytes` and the per-purpose limit. This is defense in depth only (BR1 for real enforcement). The existing MIME check for image purposes is kept.
- **Accessibility:** the progress bar uses `role="progressbar"` with `aria-valuenow/min/max` and a label. Status and error text sit in an `aria-live="polite"` region. Cancel and Retry are real buttons with the standard focus ring.
- **Resilience:** a failed upload never blocks the rest of the form. The previous value and preview are restored. Submit stays disabled only while an upload is in flight.
- **SEO / sharing:** n/a, these are authenticated forms and chat.

## 3. Sequence diagram

```mermaid
sequenceDiagram
    actor U as User
    participant C as Component (useFileUpload)
    participant S as RR server (uploads.presign action)
    participant API as Backend GraphQL
    participant S3 as S3

    U->>C: pick file
    C->>C: validate type + size
    loop attempt 1..3 (auto-retry on network error, timeout, 5xx, expired URL)
        C->>S: POST /uploads/presign (purpose, fileName, contentType, sizeBytes)
        S->>S: validate purpose, MIME, sizeBytes <= limit
        S->>API: generateUploadUrl (token)
        API-->>S: uploadUrl, publicUrl, key
        S-->>C: uploadUrl, publicUrl, key
        C->>S3: PUT file (XHR, upload.onprogress)
        S3-->>C: 200 (or error)
    end
    C-->>U: done: value ready for the next submit / send
    U->>C: Cancel
    C->>S3: xhr.abort()
    Note over C: state back to idle, no error shown
    Note over C,API: Attach step unchanged: the key rides along on the post / profile / sendMessage mutation
```

## 4. Routes & data flow

| Path | Module | Type | Access | Exports | Change |
|---|---|---|---|---|---|
| `/uploads/presign` | `routes/uploads/uploads.presign.tsx` | resource route | protected (`requireTokenFromContext`) | `action` | changed |

- **Loader:** none.
- **Action (presign):** reads `purpose`, `fileName`, `contentType` and the new `sizeBytes` (new `UploadFormField.SizeBytes`, no raw string).
  - `sizeBytes` must be a positive integer. Otherwise `data({ error: 'Invalid file size.' }, { status: 400 })`.
  - `sizeBytes` must be `<= maxUploadSizeForPurpose(purpose)`. Otherwise `data({ error: 'File is too large. Max size is X.' }, { status: 400 })`.
  - `sizeBytes` is **not** forwarded to the backend until BR1 lands, because the generated input type has no such field.
  - Success and other error shapes are unchanged: `data(payload)` and `toActionError(...)`.
- **Revalidation:** n/a. The route has no loader.
- **Navigation:** none. Direct uploads stay plain `fetch` + XHR, with no `<Form>` or fetcher (see `.local/webhooks.md` §4). XHR is needed only for the S3 PUT. The presign call stays `fetch`, with an `AbortSignal`.
- **Client-only data:** progress, abort and retry are browser-only state in event handlers. They cannot come from a loader.

New / changed client modules:

- `app/lib/upload-constraints.ts`: add `maxUploadSizeForPurpose(purpose)`, shared by the action and the components (not `.server`, because the browser needs it for pre-validation).
- `app/lib/upload-file.ts` (new): `uploadFile({ file, purpose, signal, onProgress, onRetry })` with presign, XHR PUT, retry policy and abort, returning `{ key, url, mimeType, sizeBytes, originalFileName }`. It throws `UploadCancelledError` on abort.
- `app/hooks/use-file-upload.ts` (new): state machine `idle | uploading | error | done` with `progress`, `attempt`, `error`, `start(file)`, `retry()`, `cancel()`, `reset()`. It keeps the last `File` in a ref and aborts on unmount.
- `app/components/UploadProgress.tsx` (new, presentational): progress bar, status text, Cancel and Retry buttons. Built from the shared UI kit (`Button`) and semantic tokens, with no new colors.
- `ImageUploadField.tsx` and `ChatWindow.tsx`: replace the inline presign and PUT code with the hook and `UploadProgress`. Their public props and hidden-input contract are unchanged.

## 5. API operations consumed

#### New

- none

#### Changed

- Presign action → `generateUploadUrlMutation(token, { purpose, fileName, contentType })`: **unchanged for now**. `sizeBytes` is not sent (BR1). No codegen or schema change.
- S3 PUT (unchanged contract): `Content-Type` header must still equal the presigned `contentType`.

#### Removed

- The duplicated presign + PUT blocks in `ImageUploadField.tsx` and `ChatWindow.tsx`.

No codegen needed. Run `npm run typecheck` (route types are regenerated for `uploads.presign`).

## 6. Backend requirements

| # | Need (frontend perspective) | Why the UI needs it | Errors to tell apart | Status / decision |
|---|---|---|---|---|
| BR1 | `GenerateUploadUrlInput` accepts an optional `sizeBytes: Int` and the returned PUT URL is bound to it (signed `Content-Length`, or switch to a presigned POST with `content-length-range`) | So an oversize file is rejected by storage itself, not only by client-reported checks | `FILE_TOO_LARGE` (400) vs other validation errors, so the UI shows the right message and does not retry | **Flagged**. Decision: validate in the RR action now, no wait. Today's guard is `verifyUploadedObject`, which runs at attach time (post, avatar, `sendMessage`), after the object is already in S3. |

Checked against the backend: the limits match (5 MB images, 25 MB chat, `storage/constants/common.ts`), and all three purposes (`POST_IMAGE`, `USER_AVATAR`, `CHAT_ATTACHMENT`) are verified at attach time. `maxUploadSizeForPurpose` must cover all three. Chat V2 (`ChatWindowV2`) has no upload code, so it is out of scope.

Notes, not requirements: the retry design assumes presign is safe to call repeatedly and that an expired URL returns 403 from S3. The bucket CORS rules already allow the browser PUT, and XHR uses the same rules as `fetch`.

## 7. UI states & components

`useFileUpload` state, rendered by `UploadProgress`:

| State | UI |
|---|---|
| idle | Normal "Upload image" / attach button. |
| uploading | Progress bar with `NN%`, the file name, and a **Cancel** button. Submit or send is disabled (existing `onUploadingChange` / `uploadingAttachment`). The image preview shows the local object URL. |
| retrying (uploading, attempt > 1) | Same bar with "Connection problem, retrying (2/3)…". Cancel stays available. |
| error | Danger text with the message and a **Retry** button. The previous value and preview are restored. Retry reuses the stored file. |
| done | `ImageUploadField`: hidden inputs filled, preview kept. `ChatWindow`: pending-attachment chip shown (existing). |
| cancelled | Back to idle with no error text. The previous value is restored. |

- Client-side validation (type, size) happens before `start()`, so those errors never enter the retry path.
- Unmount, or a new `start()` while uploading, aborts the running XHR. The `ChatWindow` is keyed by room, so a room switch unmounts it and aborts.
- `ImageUploadField` revokes the previous object URL when it is replaced, cancelled or unmounted.
- The progress bar and error text are not hydration-sensitive, because they exist only after a user event.

## 8. SSR, SEO, hydration & bundle

- SSR output is unchanged. The hook and helper touch `XMLHttpRequest` and `AbortController` only inside handlers and effects, never during render, so there is no server or client markup mismatch.
- `use-file-upload.ts` and `upload-file.ts` are client modules with no `.server` imports. `maxUploadSizeForPurpose` lives in `upload-constraints.ts` (already shared).
- Bundle: no dependency added. Net client code is roughly neutral, since one helper replaces two copies.
- No `meta`, canonical or Open Graph impact.

## 9. Actions

| Action | Trigger | Where | Success | Error |
|---|---|---|---|---|
| Presign (`uploads.presign` `action`) | `uploadFile` before every attempt | RR server | `{ uploadUrl, publicUrl, key }` | `{ error }` with 400 (invalid size, oversize, bad MIME, bad purpose) or the `toActionError` message |
| S3 PUT | `uploadFile` after presign | browser XHR → S3 | 2xx | Network error, timeout or 5xx: auto-retry (max 2 retries, 500 ms then 1500 ms, with a fresh presign). 403 (expired URL): one retry with a fresh presign. Other 4xx: fail immediately. After the last attempt the state is `error` with a Retry button. |
| Cancel | Cancel button, unmount, new `start()` | browser | `xhr.abort()` and `fetch` abort via `AbortSignal` | n/a (not shown as an error) |
| Attach | existing post / profile mutation, `sendMessage` socket event | unchanged | unchanged | unchanged |

## 10. Best practices applied / overridden

- **Applied:** the project's `.server` split and the `paths.uploadsPresign()` helper. Form-field names come from the `UploadFormField` enum. Style variants and conditional classes use `cn()` / `Button`, with semantic tokens only. The route's `action` returns `data({ error }, { status })`. Browser APIs stay out of render. No effect-driven fetching: uploads run from event handlers.
- **Overridden (deliberately):** "mutations go through `<Form>` / fetcher". Direct-to-S3 upload is the documented exception in `CLAUDE.md` (plain `fetch`, no form). XHR replaces `fetch` for the PUT only because `fetch` cannot report upload progress.
- Code style: braces on every `if`, and an empty line before `return`.

## 11. C4 diagrams

n/a: no architectural change. The same containers talk to each other (browser, RR server, backend, S3).

## 12. Verification scenarios

1. Upload a 2 MB PNG as a post image: the bar goes 0 → 100 %, the preview shows, saving the post stores the image.
2. Cancel at about 50 %: the XHR aborts, no error text appears, the previous image is restored, and the file can be picked again.
3. Throttle the network to offline mid-upload: the UI shows "retrying (2/3)", then after the last attempt the error and a Retry button. Go back online and click Retry: it succeeds with the same file, no re-pick.
4. Make the PUT return 403 (edit the presigned URL): one automatic retry with a fresh presign. If still 403, it ends in the error state.
5. POST to `/uploads/presign` by hand with `sizeBytes` above the limit, `0`, `abc` and a missing value: each returns 400 with the expected message and no backend call.
6. Image over 5 MB or a wrong MIME type: rejected before any request (unchanged).
7. Chat: attach a 20 MB file, then switch room mid-upload: the XHR aborts, and the new room has no stale chip or error.
8. Chat: the send button is disabled while uploading, and enabled again after cancel, with the draft kept.
9. Keyboard only: Tab to Cancel and Retry, Enter activates them, and a screen reader announces progress and errors.
10. `npm run typecheck` and `npm run build` pass. `npm run format` leaves no diff.

## 13. Impact summary

| Area | Files |
|---|---|
| Changed | `app/routes/uploads/uploads.presign.tsx`, `app/enums/upload-form-field.enum.ts`, `app/lib/upload-constraints.ts`, `app/components/ImageUploadField.tsx`, `app/components/ChatWindow.tsx` |
| New | `app/lib/upload-file.ts`, `app/hooks/use-file-upload.ts`, `app/components/UploadProgress.tsx` |
| Docs | update the S3 upload section of `.local/s3-upload.md` and the "S3 direct uploads" paragraph in `CLAUDE.md` |
| Not touched | GraphQL documents, `schema.graphql`, the backend repo |
| Risk | Low: UI and client-side logic only. The action change is additive, but old clients that omit `sizeBytes` would get 400. All callers live in this repo and are updated together. |
| Sibling | The CSR app (`react_pdp_project_csr`) has the same duplicated upload code. The helper and hook could be ported there later. |

## Decision log

| # | Decision | Options | Decided by |
|---|---|---|---|
| D1 | Task name | `direct-upload-hardening`, `upload-progress-retry`, `direct-attachments-upload`, custom | User: `direct-upload-gaps` |
| D2 | Size validation | a. RR action + flag BR1, b. RR action only, c. wait for backend | User: a |
| D3 | Progress | a. XHR in a shared helper, b. XHR inline, c. new library | User: a |
| D4 | Retry | a. auto-retry transient errors + manual button, b. manual only, c. automatic only | User: a |
| D5 | Cancel | a. both components, b. images only, c. abort on unmount only | User: a |
| D6 | New hook and presentational component instead of more inline state (implied by D3 and D5) | inline per component vs `useFileUpload` + `UploadProgress` | Proposed by the design, **to confirm in review** |
| D7 | Retry policy details (2 retries, 500 ms / 1500 ms backoff, 403 retried once) | other counts and delays | Proposed by the design, **to confirm in review** |
