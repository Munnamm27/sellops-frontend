import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";
import { controlClass, Field, type FieldProps } from "./Field";

export function Textarea({ label, hint, error, id, className, rows = 3, ...props }: ComponentProps<"textarea"> & FieldProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => <textarea rows={rows} {...props} {...control} className={cn(controlClass, "py-2", className)} />}
    </Field>
  );
}
