import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

const tones = {
  neutral: "bg-hover text-ink-secondary border-line",
  info: "bg-brand-tint text-brand-dark border-brand-border",
  success: "bg-success-tint text-success-dark border-success-border",
  warning: "bg-accent-tint text-accent-ink border-accent-border",
  danger: "bg-danger-tint text-danger-dark border-danger-border",
  purple: "bg-purple-tint text-purple border-purple-border",
  // filled violet-indigo, the usual mark for AI; stands out from the tinted status badges
  ai: "bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-transparent shadow-sm",
};

export type BadgeTone = keyof typeof tones;

export function Badge({ tone = "neutral", dot = false, children }: { tone?: BadgeTone; dot?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
        tones[tone],
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
