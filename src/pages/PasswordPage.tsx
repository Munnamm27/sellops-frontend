import { useState, type FormEvent } from "react";
import { useOutletContext } from "react-router";
import { useAppDispatch } from "../app/hooks";
import { PageHeader } from "../components/PageHeader";
import { Alert, Button, Card, Input } from "../components/ui";
import { useChangePasswordMutation, useLoginMutation, type Me } from "../features/auth/authApi";
import { signedIn } from "../features/auth/authSlice";
import { errorMessage } from "../services/errorMessage";

export function PasswordPage() {
  const me = useOutletContext<Me>();
  const dispatch = useAppDispatch();
  const [change] = useChangePasswordMutation();
  const [login] = useLoginMutation();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const old_password = String(form.get("old_password"));
    const new_password = String(form.get("new_password"));
    if (new_password !== form.get("repeat_password")) {
      setMessage({ tone: "danger", text: "The two new passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      await change({ old_password, new_password }).unwrap();
      // the change ends every session, this one included, so sign in again right away
      dispatch(signedIn(await login({ identifier: (me.email ?? me.phone)!, password: new_password }).unwrap()));
      formElement.reset();
      setMessage({ tone: "success", text: "Password changed. Other devices have been signed out." });
    } catch (error) {
      setMessage({ tone: "danger", text: errorMessage(error) });
    }
    setSaving(false);
  };

  return (
    <div className="flex max-w-md flex-col gap-6">
      <PageHeader title="Password" description="Change the password you sign in with." />
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {message && <Alert tone={message.tone}>{message.text}</Alert>}
          <Input label="Current password" name="old_password" type="password" autoComplete="current-password" maxLength={128} required />
          <Input label="New password" name="new_password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
          <Input label="Repeat new password" name="repeat_password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
          <Button type="submit" className="self-start" loading={saving}>
            Change password
          </Button>
        </form>
      </Card>
    </div>
  );
}
