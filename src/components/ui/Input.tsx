import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { controlClass, Field, type FieldProps } from "./Field";

type Props = ComponentProps<"input"> & FieldProps & { icon?: ReactNode };

export function Input({ label, hint, error, icon, id, className, ...props }: Props) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted" aria-hidden>
              {icon}
            </span>
          )}
          <input {...props} {...control} className={cn(controlClass, "h-8", Boolean(icon) && "pl-9", className)} />
        </div>
      )}
    </Field>
  );
}
