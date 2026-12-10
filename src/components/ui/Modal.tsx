import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "./IconButton";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  children: ReactNode;
};

/** Native <dialog>: focus trapping and Escape come from the browser. */
export function Modal({ open, onClose, title, footer, children }: Props) {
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
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl bg-card p-0 text-ink shadow-float backdrop:bg-navy-deep/40"
    >
      {open && (
        <div className="p-5">
          <header className="mb-4 flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-[15px] font-semibold text-heading">
              {title}
            </h2>
            <IconButton label="Close" onClick={onClose}>
              <X size={16} />
            </IconButton>
          </header>
          <div>{children}</div>
          {footer && <footer className="mt-6 flex justify-end gap-2">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
