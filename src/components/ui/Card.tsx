import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type Props = {
  title?: string;
  description?: string;
  /** buttons on the right of the title */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Card({ title, description, actions, className, children }: Props) {
  return (
    <section className={cn("rounded-xl border border-line bg-card p-4 shadow-card md:p-6", className)}>
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[15px] font-semibold tracking-tight text-heading">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-ink-secondary">{description}</p>}
          </div>
          {actions && <div className="flex gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
