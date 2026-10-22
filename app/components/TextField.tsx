import type { ComponentProps, ReactNode } from 'react';

import { FieldLabel, Input } from './Input';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  labelSuffix?: ReactNode;
  hint?: ReactNode;
}

export function TextField({ label, labelSuffix, hint, id, ...inputProps }: TextFieldProps) {
  return (
    <div>
      <FieldLabel htmlFor={id}>
        {label} {labelSuffix}
      </FieldLabel>
      <Input id={id} {...inputProps} />
      {hint && <p className="mt-1 text-xs text-foreground-faint">{hint}</p>}
    </div>
  );
}
