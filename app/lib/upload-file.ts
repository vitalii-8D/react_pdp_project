import type { UploadPurpose } from '../enums/upload-purpose.enum';
import { UploadFormField } from '../enums/upload-form-field.enum';
import { paths } from './paths';

export const UPLOAD_MAX_ATTEMPTS = 3;

const RETRY_DELAYS_MS = [500, 1500];
const PUT_TIMEOUT_MS = 10 * 60 * 1000;

export interface UploadedFile {
  key: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  originalFileName: string;
}

interface UploadFileOptions {
  file: File;
  purpose: UploadPurpose;
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
  onRetry?: (nextAttempt: number, maxAttempts: number) => void;
}

export class UploadCancelledError extends Error {
  constructor() {
    super('Upload cancelled.');
    this.name = 'UploadCancelledError';
  }
}

class UploadAttemptError extends Error {
  retryable: boolean;
  // An expired presigned URL answers 403: worth one fresh presign, not the full retry budget.
  expiredUrl: boolean;

  constructor(message: string, { retryable, expiredUrl = false }: { retryable: boolean; expiredUrl?: boolean }) {
    super(message);
    this.name = 'UploadAttemptError';
    this.retryable = retryable;
    this.expiredUrl = expiredUrl;
  }
}

interface PresignResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new UploadCancelledError();
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort);
      resolve();
    }, ms);
    function handleAbort() {
      clearTimeout(timeout);
      reject(new UploadCancelledError());
    }

    signal?.addEventListener('abort', handleAbort, { once: true });
  });
}

async function presign(file: File, purpose: UploadPurpose, contentType: string, signal?: AbortSignal) {
  let response: Response;
  try {
    response = await fetch(paths.uploadsPresign(), {
      method: 'POST',
      body: new URLSearchParams({
        [UploadFormField.Purpose]: purpose,
        [UploadFormField.FileName]: file.name,
        [UploadFormField.ContentType]: contentType,
        [UploadFormField.SizeBytes]: String(file.size),
      }),
      signal,
    });
  } catch {
    throwIfAborted(signal);

    throw new UploadAttemptError('Connection problem.', { retryable: true });
  }

  const body = (await response.json().catch(() => ({}))) as Partial<PresignResult> & { error?: string };
  if (!response.ok || body.error || !body.uploadUrl || !body.publicUrl || !body.key) {
    throw new UploadAttemptError(body.error ?? 'Could not prepare the upload.', { retryable: response.status >= 500 });
  }

  return body as PresignResult;
}

function putToS3(
  file: File,
  uploadUrl: string,
  contentType: string,
  signal: AbortSignal | undefined,
  onProgress?: (percent: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let lastPercent = -1;

    function handleAbort() {
      xhr.abort();
    }

    function cleanup() {
      signal?.removeEventListener('abort', handleAbort);
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) {
        return;
      }

      // One update per whole percent, so a large file does not re-render its window continuously.
      const percent = Math.floor((event.loaded / event.total) * 100);
      if (percent !== lastPercent) {
        lastPercent = percent;
        onProgress?.(percent);
      }
    };
    xhr.onload = () => {
      cleanup();
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();

        return;
      }

      // S3 errors are XML, not the app's `{ error }` shape: only the status says whether to retry.
      reject(
        new UploadAttemptError('Could not upload the file.', {
          retryable: xhr.status >= 500,
          expiredUrl: xhr.status === 403,
        }),
      );
    };
    xhr.onerror = () => {
      cleanup();
      reject(new UploadAttemptError('Connection problem.', { retryable: true }));
    };
    xhr.ontimeout = () => {
      cleanup();
      reject(new UploadAttemptError('The upload timed out.', { retryable: true }));
    };
    xhr.onabort = () => {
      cleanup();
      reject(new UploadCancelledError());
    };

    xhr.open('PUT', uploadUrl);
    // Must equal the presigned contentType, or S3 rejects the signature.
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.timeout = PUT_TIMEOUT_MS;
    signal?.addEventListener('abort', handleAbort, { once: true });
    xhr.send(file);
  });
}

// Presign -> PUT to S3, retrying transient failures with a fresh presigned URL each time.
// Throws UploadCancelledError when `signal` aborts; any other failure is a plain Error.
export async function uploadFile({
  file,
  purpose,
  signal,
  onProgress,
  onRetry,
}: UploadFileOptions): Promise<UploadedFile> {
  const contentType = file.type || 'application/octet-stream';
  let expiredUrlRetried = false;

  for (let attempt = 1; ; attempt += 1) {
    throwIfAborted(signal);
    onProgress?.(0);

    try {
      const { uploadUrl, publicUrl, key } = await presign(file, purpose, contentType, signal);
      await putToS3(file, uploadUrl, contentType, signal, onProgress);

      return { key, url: publicUrl, mimeType: contentType, sizeBytes: file.size, originalFileName: file.name };
    } catch (error) {
      if (!(error instanceof UploadAttemptError)) {
        throw error;
      }

      const canRetryExpired = error.expiredUrl && !expiredUrlRetried;
      if ((!error.retryable && !canRetryExpired) || attempt >= UPLOAD_MAX_ATTEMPTS) {
        throw new Error(error.message);
      }

      if (canRetryExpired) {
        expiredUrlRetried = true;
      }
      onRetry?.(attempt + 1, UPLOAD_MAX_ATTEMPTS);
      await wait(RETRY_DELAYS_MS[attempt - 1] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1], signal);
    }
  }
}
