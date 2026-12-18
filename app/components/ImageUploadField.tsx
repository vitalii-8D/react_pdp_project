import { useEffect, useRef, useState } from 'react';

import type { UploadPurpose } from '../enums/upload-purpose.enum';
import { useFileUpload, UploadStatus } from '../hooks/use-file-upload';
import { ALLOWED_IMAGE_MIME_TYPES, maxUploadSizeForPurpose } from '../lib/upload-constraints';
import { cn } from '../lib/cn';
import { TextField } from './TextField';
import { buttonStyles } from './Button';
import { fieldLabelClassName } from './Input';
import { UploadProgress } from './UploadProgress';

interface UploadedImageValue {
  key: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  originalFileName: string;
  altText?: string;
}

interface ImageUploadFieldFieldNames {
  key: string;
  url: string;
  mimeType: string;
  sizeBytes: string;
  originalFileName: string;
}

interface ImageUploadFieldProps {
  purpose: UploadPurpose;
  label: string;
  hint?: string;
  shape?: 'rectangle' | 'circle';
  fieldNames: ImageUploadFieldFieldNames;
  altTextField?: { name: string; label: string; defaultValue?: string };
  defaultValue?: UploadedImageValue;
  onUploadingChange?: (uploading: boolean) => void;
}

export function ImageUploadField({
  purpose,
  label,
  hint,
  shape = 'rectangle',
  fieldNames,
  altTextField,
  defaultValue,
  onUploadingChange,
}: ImageUploadFieldProps) {
  const [current, setCurrent] = useState<UploadedImageValue | undefined>(defaultValue);
  // Object URL of the picked file: shown while it uploads and once it is done, never after a cancel/failure.
  const [localPreview, setLocalPreview] = useState<string>();
  const [validationError, setValidationError] = useState<string>();

  const upload = useFileUpload({
    purpose,
    onSuccess: setCurrent,
  });
  const { status, isUploading } = upload;

  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  const localPreviewRef = useRef(localPreview);
  useEffect(() => {
    localPreviewRef.current = localPreview;
  }, [localPreview]);
  useEffect(() => {
    return () => {
      if (localPreviewRef.current) {
        URL.revokeObjectURL(localPreviewRef.current);
      }
    };
  }, []);

  function replaceLocalPreview(next: string | undefined) {
    if (localPreview) {
      URL.revokeObjectURL(localPreview);
    }
    setLocalPreview(next);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
      setValidationError('Unsupported file type. Use JPEG, PNG, WebP or GIF.');

      return;
    }
    if (file.size > maxUploadSizeForPurpose(purpose)) {
      setValidationError('File is too large. Max size is 5MB.');

      return;
    }

    setValidationError(undefined);
    replaceLocalPreview(URL.createObjectURL(file));
    void upload.start(file);
  }

  function handleCancel() {
    upload.cancel();
    replaceLocalPreview(undefined);
  }

  const showLocalPreview = status === UploadStatus.Uploading || status === UploadStatus.Done;
  const preview = showLocalPreview && localPreview ? localPreview : current?.url;
  const errorMessage = validationError ?? (status === UploadStatus.Error ? upload.error : undefined);

  return (
    <div>
      <span className={fieldLabelClassName}>{label}</span>

      {preview && (
        <img
          src={preview}
          alt=""
          className={cn(
            'mb-2 max-h-40 w-auto border border-border object-contain',
            shape === 'circle' ? 'rounded-full' : 'rounded-xl',
          )}
        />
      )}

      <label className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
        {preview ? 'Change image' : 'Upload image'}
        <input type="file" accept={ALLOWED_IMAGE_MIME_TYPES.join(',')} className="hidden" onChange={handleFileChange} />
      </label>

      {hint && !errorMessage && <p className="mt-1 text-xs text-foreground-faint">{hint}</p>}
      {validationError && <p className="mt-1 text-xs text-danger">{validationError}</p>}
      <UploadProgress
        status={status}
        progress={upload.progress}
        attempt={upload.attempt}
        maxAttempts={upload.maxAttempts}
        fileName={upload.fileName}
        error={upload.error}
        onCancel={handleCancel}
        onRetry={() => {
          setValidationError(undefined);
          upload.retry();
        }}
      />

      <input type="hidden" name={fieldNames.key} value={current?.key ?? ''} />
      <input type="hidden" name={fieldNames.url} value={current?.url ?? ''} />
      <input type="hidden" name={fieldNames.mimeType} value={current?.mimeType ?? ''} />
      <input type="hidden" name={fieldNames.sizeBytes} value={current?.sizeBytes ?? ''} />
      <input type="hidden" name={fieldNames.originalFileName} value={current?.originalFileName ?? ''} />

      {altTextField && (
        <div className="mt-3">
          <TextField
            id={altTextField.name}
            label={altTextField.label}
            name={altTextField.name}
            type="text"
            defaultValue={altTextField.defaultValue}
          />
        </div>
      )}
    </div>
  );
}
