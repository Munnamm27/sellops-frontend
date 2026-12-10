import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "role"> & { label: string };

export function Switch({ label, ...props }: Props) {
  return (
    <label className="inline-flex items-center gap-2.5 has-disabled:opacity-50">
      <input type="checkbox" role="switch" className="peer sr-only" {...props} />
      <span
        aria-hidden
        className="relative h-5 w-9 shrink-0 rounded-full bg-line-strong transition after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow-card after:transition peer-checked:bg-success peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"
      />
      <span className="text-[13px] text-ink">{label}</span>
    </label>
  );
}
