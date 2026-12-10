import { useId, useState, type FormEvent, type ReactNode } from "react";
import { errorMessage } from "../services/errorMessage";
import { Alert, Button, Modal, type ButtonProps } from "./ui";

type Props = {
  title: string;
  submitLabel: string;
  variant?: ButtonProps["variant"];
  onClose: () => void;
  /** throw (e.g. with .unwrap()) to keep the dialog open and show the error */
  onSubmit: (form: FormData) => Promise<unknown>;
  children: ReactNode;
};

/** A dialog holding a form. Mount it to open it. */
export function FormModal({ title, submitLabel, variant = "primary", onClose, onSubmit, children }: Props) {
  const id = useId();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setFailure("");
    try {
      await onSubmit(form);
      onClose();
    } catch (error) {
      setFailure(errorMessage(error));
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={id} variant={variant} loading={saving}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={id} onSubmit={submit} className="flex flex-col gap-4">
        {failure && <Alert tone="danger">{failure}</Alert>}
        {children}
      </form>
    </Modal>
  );
}
