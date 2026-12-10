import { useId, type ReactNode } from "react";

export type FieldProps = {
  label?: string;
  hint?: string;
  error?: string;
};

type ControlProps = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

/** Label, hint and error message around a form control. */
export function Field({ label, hint, error, id, children }: FieldProps & { id?: string; children: (control: ControlProps) => ReactNode }) {
  const generated = useId();
  const controlId = id ?? generated;
  const message = error ?? hint;
  const messageId = message ? `${controlId}-message` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={controlId} className="text-xs font-medium text-ink">
          {label}
        </label>
      )}
      {children({ id: controlId, "aria-invalid": Boolean(error), "aria-describedby": messageId })}
      {message && (
        <p id={messageId} className={error ? "text-xs text-danger-dark" : "text-xs text-ink-secondary"}>
          {message}
        </p>
      )}
    </div>
  );
}

export const controlClass =
  "w-full rounded-lg border border-line-strong bg-card px-3 text-[13px] text-ink shadow-card placeholder:text-muted transition " +
  "outline-none hover:border-muted/60 focus:border-brand focus:ring-3 focus:ring-brand/15 " +
  "aria-invalid:border-danger aria-invalid:focus:ring-danger/20 " +
  "disabled:bg-surface disabled:text-ink-secondary";
