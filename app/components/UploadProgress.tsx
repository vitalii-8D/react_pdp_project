import { UploadStatus } from '../hooks/use-file-upload';
import { Button } from './Button';

interface UploadProgressProps {
  status: UploadStatus;
  progress: number;
  attempt: number;
  maxAttempts: number;
  fileName?: string;
  error?: string;
  onCancel: () => void;
  onRetry: () => void;
}

// Progress bar + Cancel while uploading, error + Retry after a failure. Renders nothing otherwise.
export function UploadProgress({
  status,
  progress,
  attempt,
  maxAttempts,
  fileName,
  error,
  onCancel,
  onRetry,
}: UploadProgressProps) {
  const isUploading = status === UploadStatus.Uploading;
  const isRetrying = isUploading && attempt > 1;
  const label = fileName ? `Uploading ${fileName}` : 'Uploading';

  return (
    <div className="mt-1 flex flex-col gap-1">
      {isUploading && (
        <div className="flex items-center gap-2">
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-1.5 min-w-24 grow overflow-hidden rounded-full bg-surface-subtle"
          >
            <div className="h-full bg-brand-solid transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          <span className="w-9 shrink-0 text-right text-xs text-foreground-subtle tabular-nums">{progress}%</span>
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      )}

      <div aria-live="polite" className="text-xs">
        {isRetrying && (
          <p className="text-foreground-subtle">
            Connection problem, retrying ({attempt}/{maxAttempts})…
          </p>
        )}
        {status === UploadStatus.Error && error && (
          <p className="flex items-center gap-2 text-danger">
            <span>{error}</span>
            <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </p>
        )}
      </div>
    </div>
  );
}
