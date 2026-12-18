import { useCallback, useEffect, useRef, useState } from 'react';

import type { UploadPurpose } from '../enums/upload-purpose.enum';
import { UPLOAD_MAX_ATTEMPTS, UploadCancelledError, uploadFile, type UploadedFile } from '../lib/upload-file';

export enum UploadStatus {
  Idle = 'idle',
  Uploading = 'uploading',
  Error = 'error',
  Done = 'done',
}

interface UseFileUploadOptions {
  purpose: UploadPurpose;
  onSuccess?: (uploaded: UploadedFile) => void;
}

// State machine around `uploadFile`: idle | uploading | error | done.
// Keeps the last file so `retry()` needs no re-pick, and aborts the running upload on unmount.
export function useFileUpload({ purpose, onSuccess }: UseFileUploadOptions) {
  const [status, setStatus] = useState<UploadStatus>(UploadStatus.Idle);
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(1);
  const [error, setError] = useState<string>();
  const [fileName, setFileName] = useState<string>();

  const fileRef = useRef<File | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  const run = useCallback(
    async (file: File) => {
      // A new run supersedes the running one.
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      fileRef.current = file;

      setFileName(file.name);
      setStatus(UploadStatus.Uploading);
      setProgress(0);
      setAttempt(1);
      setError(undefined);

      try {
        const uploaded = await uploadFile({
          file,
          purpose,
          signal: controller.signal,
          onProgress: (percent) => {
            if (!controller.signal.aborted) {
              setProgress(percent);
            }
          },
          onRetry: (nextAttempt) => {
            if (!controller.signal.aborted) {
              setAttempt(nextAttempt);
            }
          },
        });
        if (controller.signal.aborted) {
          return;
        }

        setProgress(100);
        setStatus(UploadStatus.Done);
        onSuccessRef.current?.(uploaded);
      } catch (uploadError) {
        // A cancelled or superseded run must not touch state: cancel()/the next run owns it.
        if (controller.signal.aborted || uploadError instanceof UploadCancelledError) {
          return;
        }

        setStatus(UploadStatus.Error);
        setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.');
      }
    },
    [purpose],
  );

  const start = useCallback((file: File) => run(file), [run]);

  const retry = useCallback(() => {
    if (fileRef.current) {
      void run(fileRef.current);
    }
  }, [run]);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    fileRef.current = null;
    setStatus(UploadStatus.Idle);
    setProgress(0);
    setAttempt(1);
    setError(undefined);
    setFileName(undefined);
  }, []);

  // Cancelling is a reset: back to idle, no error shown.
  const cancel = reset;

  return {
    status,
    progress,
    attempt,
    maxAttempts: UPLOAD_MAX_ATTEMPTS,
    error,
    fileName,
    isUploading: status === UploadStatus.Uploading,
    start,
    retry,
    cancel,
    reset,
  };
}
