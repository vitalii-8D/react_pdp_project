import { useState } from 'react';
import { redirect, Form, Link, useNavigation } from 'react-router';

import type { Route } from './+types/profile.edit';
import { requireUserFromContext } from '../../lib/auth.server';
import { updateUserMutation, updateAvatarMutation } from '../../lib/graphql/users.server';
import { toActionError } from '../../lib/graphql-client.server';
import { AuthFormField } from '../../enums/auth-form-field.enum';
import { AvatarFormField } from '../../enums/avatar-form-field.enum';
import { UploadPurpose } from '../../enums/upload-purpose.enum';
import { paths } from '../../lib/paths';
import { cardClassName } from '../../components/Card';
import { TextField } from '../../components/TextField';
import { AddressAutocompleteField } from '../../components/AddressAutocompleteField';
import { ImageUploadField } from '../../components/ImageUploadField';
import { Button, buttonStyles } from '../../components/Button';
import { PageHeader } from '../../components/PageHeader';
import { ErrorMessage } from '../../components/PageStatus';
import { cn } from '../../lib/cn';

export async function loader({ request, context }: Route.LoaderArgs) {
  // The auth middleware's user already carries the full avatar record - no need to fetch `me` again.
  const { user } = await requireUserFromContext(request, context);

  return { user };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { token, user } = await requireUserFromContext(request, context);
  const formData = await request.formData();

  const name = String(formData.get(AuthFormField.Name) ?? '');
  const email = String(formData.get(AuthFormField.Email) ?? '');
  const ageRaw = String(formData.get(AuthFormField.Age) ?? '');
  const age = ageRaw ? Number(ageRaw) : undefined;
  const cityRaw = String(formData.get(AuthFormField.City) ?? '').trim();
  const latRaw = String(formData.get(AuthFormField.Lat) ?? '').trim();
  const lonRaw = String(formData.get(AuthFormField.Lon) ?? '').trim();
  const password = String(formData.get(AuthFormField.Password) ?? '');

  const avatarKey = String(formData.get(AvatarFormField.AvatarKey) ?? '').trim();

  try {
    await updateUserMutation(token, {
      id: user.id,
      name,
      email,
      age,
      city: cityRaw || undefined,
      ...(latRaw && lonRaw ? { latitude: Number(latRaw), longitude: Number(lonRaw) } : {}),
      ...(password ? { password } : {}),
    });

    // Only a newly uploaded image changes the avatar - an untouched field still posts the current key.
    if (avatarKey && avatarKey !== user.avatar?.key) {
      // The public URL stays in the form only for the preview - `UserAvatarInput` has no `url`.
      await updateAvatarMutation(token, {
        key: avatarKey,
        mimeType: String(formData.get(AvatarFormField.AvatarMimeType) ?? '').trim(),
        sizeBytes: Number(formData.get(AvatarFormField.AvatarSizeBytes) ?? 0),
        originalFileName: String(formData.get(AvatarFormField.AvatarOriginalFileName) ?? '').trim(),
      });
    }

    return redirect(paths.profile());
  } catch (error) {
    return toActionError(error, 'Could not update your profile.');
  }
}

export default function EditProfile({ loaderData, actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const { user } = loaderData;
  const pending = navigation.state === 'submitting';
  const [avatarUploading, setAvatarUploading] = useState(false);

  return (
    <div className="flex max-w-xl flex-col gap-section">
      <PageHeader title="Edit Profile" description="Update your account information." />

      <Form method="post" className={cn(cardClassName, 'flex flex-col gap-5 p-card-lg')}>
        {actionData?.error && <ErrorMessage message={actionData.error} />}

        <TextField id="name" label="Name" name={AuthFormField.Name} type="text" required defaultValue={user.name} />

        <TextField
          id="email"
          label="Email"
          name={AuthFormField.Email}
          type="email"
          required
          defaultValue={user.email}
        />

        <TextField id="age" label="Age" name={AuthFormField.Age} type="number" min={0} defaultValue={user.age ?? ''} />

        <AddressAutocompleteField
          label="City"
          cityFieldName={AuthFormField.City}
          latFieldName={AuthFormField.Lat}
          lonFieldName={AuthFormField.Lon}
          defaultCity={user.city ?? ''}
          defaultLat={user.latitude}
          defaultLon={user.longitude}
          hint="Search your city to enable location-based search when finding other users."
        />

        <TextField
          id="password"
          label="New Password"
          labelSuffix={<span className="font-normal text-foreground-faint">(leave blank to keep current)</span>}
          name={AuthFormField.Password}
          type="password"
          autoComplete="new-password"
        />

        <ImageUploadField
          purpose={UploadPurpose.UserAvatar}
          label="Profile photo"
          hint="JPEG, PNG, WebP or GIF, up to 5MB."
          shape="circle"
          fieldNames={{
            key: AvatarFormField.AvatarKey,
            url: AvatarFormField.AvatarUrl,
            mimeType: AvatarFormField.AvatarMimeType,
            sizeBytes: AvatarFormField.AvatarSizeBytes,
            originalFileName: AvatarFormField.AvatarOriginalFileName,
          }}
          defaultValue={
            user.avatar
              ? {
                  key: user.avatar.key,
                  url: user.avatar.url,
                  mimeType: user.avatar.mimeType,
                  sizeBytes: user.avatar.sizeBytes,
                  originalFileName: user.avatar.originalFileName,
                }
              : undefined
          }
          onUploadingChange={setAvatarUploading}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link to={paths.profile()} className={buttonStyles({ variant: 'secondary' })}>
            Cancel
          </Link>
          <Button type="submit" disabled={pending || avatarUploading} size="lg">
            {pending ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
