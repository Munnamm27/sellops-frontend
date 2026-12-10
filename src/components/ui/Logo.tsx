import { ArrowRight } from "lucide-react";
import { cn } from "../../lib/cn";

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cn("flex size-7 items-center justify-center rounded-[7px] text-white", onDark ? "bg-brand" : "bg-navy")} aria-hidden>
        <ArrowRight size={16} />
      </span>
      <span className={cn("text-[15px] font-semibold tracking-tight", onDark ? "text-white" : "text-heading")}>
        Sell<span className="text-accent">Ops</span>
      </span>
    </span>
  );
}
