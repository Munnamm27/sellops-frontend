import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { controlClass, Field, type FieldProps } from "./Field";

type Props = ComponentProps<"select"> &
  FieldProps & {
    options: Array<{ value: string; label: string }>;
    placeholder?: string;
  };

export function Select({ label, hint, error, id, options, placeholder, className, ...props }: Props) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <select {...props} {...control} className={cn(controlClass, "h-8", className)}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
