import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Spinner } from "./Spinner";

// dark text on orange: white would not be readable enough
const primary = "bg-accent text-navy-deep shadow-card hover:bg-accent-hover active:bg-accent-dark active:text-white";
const variants = {
  primary,
  // for creating things: New order, Add product, Add user. Same look: one accent color only.
  create: primary,
  secondary: "bg-heading text-card hover:opacity-90",
  outline: "border border-line-strong bg-card text-ink shadow-card hover:bg-hover",
  ghost: "text-ink-secondary hover:bg-hover hover:text-ink",
  danger: "bg-danger text-white shadow-card hover:brightness-95",
};

const sizes = {
  sm: "h-7 px-2.5 text-xs gap-1.5",
  md: "h-8 px-3.5 text-[13px] gap-1.5",
  lg: "h-10 px-5 text-sm gap-2",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition",
        "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : icon}
      {children}
    </button>
  );
}
