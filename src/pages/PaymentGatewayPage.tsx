import { CircleCheck, Lock, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Alert, Spinner } from "../components/ui";
import {
  useFinishCheckoutMutation,
  useGetCheckoutQuery,
  useStartCheckoutMutation,
  type CheckoutDone,
  type CheckoutStarted,
  type CheckoutSummary,
} from "../features/checkout/checkoutApi";
import { errorMessage } from "../services/errorMessage";

const PINK = "#E2136E";
const taka = (amount: string) => `৳${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

/** Public page the chat's payment link opens: shows what is due, then a bKash-style popup takes the payment. */
export function PaymentGatewayPage() {
  const link = useSearchParams()[0].get("t") ?? "";
  const { data, error, isLoading } = useGetCheckoutQuery(link, { skip: !link });
  const [start, starting] = useStartCheckoutMutation();
  const [session, setSession] = useState<CheckoutStarted | null>(null);
  const [done, setDone] = useState<CheckoutDone | null>(null);

  const pay = async () => {
    const result = await start(link);
    if (!result.data) return;
    // a real gateway hosts its own page
    if (result.data.redirect_url) window.location.assign(result.data.redirect_url);
    else setSession(result.data);
  };

  let body;
  if (!link) body = <Alert tone="danger">This payment link is incomplete. Ask the shop for a new one.</Alert>;
  else if (isLoading) body = <Spinner className="mx-auto" />;
  else if (error || !data) body = <Alert tone="danger">{errorMessage(error)}</Alert>;
  else if (done) body = <Paid done={done} shop={data.shop} />;
  else
    body = (
      <>
        <p className="text-xs font-medium uppercase tracking-widest text-ink-secondary">{data.shop}</p>
        <h1 className="mt-1 text-[15px] font-semibold text-heading">Order {data.order_number}</h1>
        <p className="mt-6 text-xs text-ink-secondary">Amount to pay</p>
        <p className="text-3xl font-semibold tracking-tight text-heading">{taka(data.amount)}</p>
        <div className="mt-6 space-y-3">
          {data.waiting_for_approval && !data.closed && (
            <Alert tone="info">Part of this order is already paid and waiting for the shop to check it.</Alert>
          )}
          {data.closed ? (
            <Alert tone={Number(data.amount) <= 0 ? "success" : "warning"}>{data.closed}</Alert>
          ) : (
            <button
              type="button"
              onClick={pay}
              disabled={starting.isLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-[14px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              style={{ background: PINK }}
            >
              {starting.isLoading ? <Spinner size="sm" /> : "Pay with bKash"}
            </button>
          )}
          {starting.error && <Alert tone="danger">{errorMessage(starting.error)}</Alert>}
        </div>
      </>
    );

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4 py-10">
      <main className="w-full max-w-sm rounded-xl border border-line bg-card p-6 shadow-card">{body}</main>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-secondary">
        <Lock size={12} aria-hidden /> Payments by SellOps
      </p>
      {session && data && !done && (
        <BkashPopup
          summary={data}
          session={session}
          onClose={() => setSession(null)}
          onPaid={(result) => {
            setSession(null);
            setDone(result);
          }}
        />
      )}
    </div>
  );
}

function Paid({ done, shop }: { done: CheckoutDone; shop: string }) {
  return (
    <div className="text-center">
      <CircleCheck size={44} className="mx-auto text-success" aria-hidden />
      <h1 className="mt-3 text-lg font-semibold text-heading">Payment received</h1>
      <p className="mt-1 text-[13px] text-ink-secondary">
        {taka(done.amount)} paid to {shop} for order {done.order_number}.
      </p>
      <p className="mt-4 rounded-lg bg-surface px-3 py-2 text-[13px] text-ink">
        Transaction ID <span className="font-mono font-semibold">{done.transaction_id}</span>
      </p>
      <p className="mt-4 text-xs text-ink-secondary">You can close this page. The shop will message you too.</p>
    </div>
  );
}

type PopupProps = {
  summary: CheckoutSummary;
  session: CheckoutStarted;
  onClose: () => void;
  onPaid: (done: CheckoutDone) => void;
};

/** The dummy gateway: any 11-digit number and 5-digit PIN pass. The PIN never leaves the browser. */
function BkashPopup({ summary, session, onClose, onPaid }: PopupProps) {
  const [step, setStep] = useState<"phone" | "pin">("phone");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [finish, finishing] = useFinishCheckoutMutation();
  const valid = step === "phone" ? /^01[3-9]\d{8}$/.test(phone) : /^\d{5}$/.test(pin);

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    if (step === "phone") return setStep("pin");
    const result = await finish({ payment_id: session.payment_id, phone });
    if (result.data) onPaid(result.data);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal aria-label="bKash payment">
      <form onSubmit={confirm} className="w-full max-w-[360px] overflow-hidden rounded-xl bg-white text-[#2E3440] shadow-2xl">
        <header className="flex items-center justify-between px-5 py-3" style={{ background: PINK }}>
          <span className="text-xl font-bold italic tracking-tight text-white">bKash</span>
          <span className="rounded bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Demo</span>
          <button type="button" onClick={onClose} aria-label="Close" className="text-white/90 hover:text-white">
            <X size={18} />
          </button>
        </header>

        <div className="flex items-center justify-between border-b border-[#EAEDF1] px-5 py-3 text-[13px]">
          <div>
            <p className="font-semibold">{summary.shop}</p>
            <p className="text-xs text-[#5A6475]">Invoice: {summary.order_number}</p>
          </div>
          <p className="text-lg font-semibold">{taka(session.amount)}</p>
        </div>

        <div className="px-5 py-6 text-center" style={{ background: PINK }}>
          {step === "phone" ? (
            <label className="block text-[13px] text-white">
              Your bKash Account number
              <input
                key="phone"
                autoFocus
                inputMode="numeric"
                autoComplete="tel"
                maxLength={11}
                placeholder="e.g 01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="mt-3 w-full rounded-md bg-white px-3 py-2.5 text-center text-[15px] tracking-wider text-[#2E3440] outline-none"
              />
            </label>
          ) : (
            <label className="block text-[13px] text-white">
              Enter PIN of your bKash Account number
              <span className="block text-xs text-white/80">{phone}</span>
              <input
                key="pin"
                autoFocus
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={5}
                placeholder="Enter PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                className="mt-3 w-full rounded-md bg-white px-3 py-2.5 text-center text-[15px] tracking-[0.4em] text-[#2E3440] outline-none"
              />
            </label>
          )}
          {finishing.error && <p className="mt-3 rounded-md bg-white/95 px-3 py-2 text-xs text-[#A32020]">{errorMessage(finishing.error)}</p>}
          <p className="mt-4 text-[11px] text-white/80">Demo gateway: any number and PIN work, no money moves.</p>
        </div>

        <footer className="grid grid-cols-2 text-[13px] font-semibold uppercase">
          <button type="button" onClick={onClose} className="bg-[#D1D1D1] py-3 text-[#2E3440] hover:bg-[#C4C4C4]">
            Close
          </button>
          <button
            type="submit"
            disabled={!valid || finishing.isLoading}
            className="flex items-center justify-center bg-[#A8A8A8] py-3 text-white enabled:bg-[#7A0E3F] hover:enabled:bg-[#5E0B31]"
          >
            {finishing.isLoading ? <Spinner size="sm" /> : "Confirm"}
          </button>
        </footer>
      </form>
    </div>
  );
}
