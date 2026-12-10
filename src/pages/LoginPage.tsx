import { Boxes, Lock, ShieldCheck, Truck, User } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { Alert, Button, Input, Logo, ThemeToggle } from "../components/ui";
import { useLoginMutation } from "../features/auth/authApi";
import { signedIn } from "../features/auth/authSlice";
import { errorMessage } from "../services/errorMessage";

const highlights = [
  { icon: Boxes, text: "Know what is in stock before you sell it" },
  { icon: Truck, text: "Follow every order until it is delivered" },
  { icon: ShieldCheck, text: "Give each person only the access they need" },
];

export function LoginPage() {
  const signedInAlready = useAppSelector((state) => Boolean(state.auth.tokens));
  const from = useLocation().state?.from ?? "/";
  const dispatch = useAppDispatch();
  const [login, { isLoading, error }] = useLoginMutation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  if (signedInAlready) return <Navigate to={from} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await login({ identifier: identifier.trim(), password });
    if (result.data) dispatch(signedIn(result.data));
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between m-2 rounded-2xl bg-navy-deep p-12 text-white lg:flex">
        <Logo onDark />
        <div>
          <h2 className="max-w-md text-4xl font-semibold leading-[1.15] tracking-[-0.03em]">Inventory, orders and delivery in one place.</h2>
          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/80">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/10" aria-hidden>
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">SellOps</p>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-12">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-heading">Sign in</h1>
          <p className="mt-1 text-[13px] text-ink-secondary">Use your email or phone number.</p>

          <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
            {error && <Alert tone="danger">{errorMessage(error)}</Alert>}
            <Input
              label="Email or phone"
              icon={<User size={15} />}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username"
              required
              autoFocus
            />
            <Input
              label="Password"
              type="password"
              icon={<Lock size={15} />}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              maxLength={128}
              required
            />
            <Button type="submit" size="lg" loading={isLoading}>
              Sign in
            </Button>
          </form>
          <p className="mt-6 text-xs text-ink-secondary">No account? Ask your organization owner to add you.</p>
        </div>
      </main>
    </div>
  );
}
