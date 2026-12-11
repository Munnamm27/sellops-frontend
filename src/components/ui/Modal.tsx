import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "./IconButton";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  /** for long text, like a prompt editor */
  wide?: boolean;
  children: ReactNode;
};

/** Native <dialog>: focus trapping and Escape come from the browser. */
export function Modal({ open, onClose, title, footer, wide = false, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // a click on the dialog element itself is a click on the backdrop
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      className={`m-auto ${wide ? "w-[min(48rem,calc(100vw-2rem))]" : "w-[min(32rem,calc(100vw-2rem))]"} rounded-2xl bg-card p-0 text-ink shadow-float backdrop:bg-black/30 backdrop:backdrop-blur-[2px]`}
    >
      {open && (
        <div>
          <header className="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
            <h2 id={titleId} className="text-[15px] font-semibold text-heading">
              {title}
            </h2>
            <IconButton label="Close" onClick={onClose}>
              <X size={16} />
            </IconButton>
          </header>
          <div className="px-5 pb-5 pt-3">{children}</div>
          {footer && <footer className="flex justify-end gap-2 rounded-b-2xl border-t border-line bg-surface/60 px-5 py-3">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
