import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

type Props = ComponentProps<"button"> & {
  /** read by screen readers and shown on hover */
  label: string;
  tone?: "default" | "danger";
};

export function IconButton({ label, tone = "default", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg text-ink-secondary transition",
        "disabled:pointer-events-none disabled:opacity-40",
        tone === "danger" ? "hover:bg-danger-tint hover:text-danger-dark" : "hover:bg-brand-tint hover:text-brand-dark",
        className,
      )}
      {...props}
    />
  );
}
