import { useState } from 'react';
import { Form, Link } from 'react-router';

import { formatSlug } from '../lib/format-slug';
import { PostFormField } from '../enums/post-form-field.enum';
import { PostStatus } from '../enums/post-status.enum';
import { UploadPurpose } from '../enums/upload-purpose.enum';
import { cn } from '../lib/cn';
import { cardClassName } from './Card';
import { FieldLabel, fieldLabelClassName, Select, Textarea } from './Input';
import { ErrorMessage } from './PageStatus';
import { TextField } from './TextField';
import { ImageUploadField } from './ImageUploadField';
import { Button, buttonStyles } from './Button';
import type { CategoryEntity } from '../lib/types';

interface PostFormImageDefaultValue {
  key: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  originalFileName: string;
  altText?: string;
}

interface PostFormDefaultValues {
  title: string;
  content: string;
  slug: string;
  status: PostStatus;
  categoryIds: string[];
  image?: PostFormImageDefaultValue;
}

interface PostFormProps {
  categories: CategoryEntity[];
  defaultValues?: Partial<PostFormDefaultValues>;
  error?: string;
  pending?: boolean;
  cancelTo: string;
  submitLabel: string;
}

export function PostForm({ categories, defaultValues, error, pending, cancelTo, submitLabel }: PostFormProps) {
  const [slug, setSlug] = useState(defaultValues?.slug ?? formatSlug(defaultValues?.title ?? ''));
  const [imageUploading, setImageUploading] = useState(false);

  return (
    <Form method="post" className={cn(cardClassName, 'flex flex-col gap-5 p-card-lg')}>
      {error && <ErrorMessage message={error} />}

      <TextField
        id="title"
        label="Title"
        name={PostFormField.Title}
        type="text"
        required
        defaultValue={defaultValues?.title}
        onChange={(event) => setSlug(formatSlug(event.target.value))}
      />

      <TextField
        id="slug"
        label="Slug"
        name={PostFormField.Slug}
        type="text"
        required
        value={slug}
        onChange={(event) => setSlug(event.target.value)}
        className="font-mono"
        hint="Auto-generated from the title. Used in the post's URL."
      />

      <div>
        <FieldLabel htmlFor="content">Content</FieldLabel>
        <Textarea id="content" name={PostFormField.Content} required rows={6} defaultValue={defaultValues?.content} />
      </div>

      <ImageUploadField
        purpose={UploadPurpose.PostImage}
        label="Cover image"
        hint="JPEG, PNG, WebP or GIF, up to 5MB."
        fieldNames={{
          key: PostFormField.ImageKey,
          url: PostFormField.ImageUrl,
          mimeType: PostFormField.ImageMimeType,
          sizeBytes: PostFormField.ImageSizeBytes,
          originalFileName: PostFormField.ImageOriginalFileName,
        }}
        altTextField={{
          name: PostFormField.ImageAlt,
          label: 'Image alt text',
          defaultValue: defaultValues?.image?.altText,
        }}
        defaultValue={defaultValues?.image}
        onUploadingChange={setImageUploading}
      />

      {categories.length > 0 && (
        <div>
          <span className={fieldLabelClassName}>Categories</span>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <label
                key={category.id}
                className="flex cursor-pointer items-center rounded-full border border-border px-3 py-1.5 text-sm text-foreground-muted transition-colors has-checked:border-brand-accent has-checked:bg-brand-subtle has-checked:text-brand-strong"
              >
                <input
                  type="checkbox"
                  name={PostFormField.CategoryIds}
                  value={category.id}
                  defaultChecked={defaultValues?.categoryIds?.includes(category.id)}
                  className="mr-2"
                />
                {category.name}
              </label>
            ))}
          </div>
        </div>
      )}

      <div>
        <FieldLabel htmlFor="status">Status</FieldLabel>
        <Select id="status" name={PostFormField.Status} defaultValue={defaultValues?.status ?? PostStatus.Draft}>
          <option value={PostStatus.Draft}>Draft</option>
          <option value={PostStatus.Published}>Published</option>
          <option value={PostStatus.Archived}>Archived</option>
        </Select>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Link to={cancelTo} className={buttonStyles({ variant: 'secondary' })}>
          Cancel
        </Link>
        <Button type="submit" disabled={pending || imageUploading} size="lg">
          {pending ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </Form>
  );
}
