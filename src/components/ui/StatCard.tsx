import type { ReactNode } from "react";

export function StatCard({ label, value, icon, hint }: { label: string; value: ReactNode; icon?: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4 shadow-card">
      <div className="flex items-center justify-between text-ink-secondary">
        <span className="text-xs font-medium">{label}</span>
        {icon && (
          <span className="flex size-8 items-center justify-center rounded-lg bg-hover text-ink-secondary" aria-hidden>
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-heading tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-secondary">{hint}</div>}
    </div>
  );
}
