import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type"> & { label: string; description?: string };

export function Checkbox({ label, description, ...props }: Props) {
  return (
    <label className="flex items-start gap-2.5 has-disabled:opacity-50">
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand" {...props} />
      <span>
        <span className="block text-[13px] text-ink">{label}</span>
        {description && <span className="block text-xs text-ink-secondary">{description}</span>}
      </span>
    </label>
  );
}
