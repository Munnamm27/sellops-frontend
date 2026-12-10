import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/cn";

const sizes = { sm: 14, md: 20, lg: 32 };

export function Spinner({ size = "md", className }: { size?: keyof typeof sizes; className?: string }) {
  return (
    <span role="status" className={cn("inline-flex", className)}>
      <LoaderCircle size={sizes[size]} className="animate-spin" aria-hidden />
      <span className="sr-only">Loading</span>
    </span>
  );
}
