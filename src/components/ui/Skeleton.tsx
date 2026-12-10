import { cn } from "../../lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("h-3.5 animate-pulse rounded-md bg-line", className)} aria-hidden />;
}
