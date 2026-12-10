import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

const tones = {
  neutral: "bg-surface text-ink-secondary border-line-strong",
  info: "bg-brand-tint text-brand-dark border-brand-border",
  success: "bg-success-tint text-success-dark border-success-border",
  warning: "bg-accent-tint text-accent-ink border-accent-border",
  danger: "bg-danger-tint text-danger-dark border-danger-border",
  purple: "bg-purple-tint text-purple border-purple-border",
};

export type BadgeTone = keyof typeof tones;

export function Badge({ tone = "neutral", dot = false, children }: { tone?: BadgeTone; dot?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium",
        tones[tone],
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
