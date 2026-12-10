import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

const tones = {
  info: { icon: Info, style: "bg-brand-tint text-brand-dark border-brand-border" },
  success: { icon: CircleCheck, style: "bg-success-tint text-success-dark border-success-border" },
  warning: { icon: TriangleAlert, style: "bg-accent-tint text-accent-ink border-accent-border" },
  danger: { icon: CircleAlert, style: "bg-danger-tint text-danger-dark border-danger-border" },
};

export function Alert({ tone = "info", title, children }: { tone?: keyof typeof tones; title?: string; children: ReactNode }) {
  const { icon: Icon, style } = tones[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-lg border px-3 py-2.5 text-[13px]", style)}>
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
