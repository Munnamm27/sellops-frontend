import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Spinner } from "./Spinner";

// dark text on orange: white would not be readable enough
const variants = {
  primary: "bg-accent text-navy-deep hover:bg-[#f59b1f] active:bg-accent-dark active:text-white",
  // for creating things: New order, Add product, Add user
  create: "bg-[#157a4e] text-white hover:bg-success active:bg-[#136b44]",
  secondary: "bg-navy text-white hover:brightness-125 active:bg-navy-deep",
  outline: "border border-line-strong bg-card text-ink hover:border-brand hover:text-brand-dark",
  ghost: "text-ink-secondary hover:bg-brand-tint hover:text-brand-dark",
  danger: "bg-danger text-white hover:brightness-90",
};

const sizes = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-9 px-4 text-[13px] gap-2",
  lg: "h-11 px-6 text-sm gap-2",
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
        "inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium transition",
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
