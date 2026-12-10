import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { Order, Payment } from "../features/orders/ordersApi";
import {
  useAddPaymentMutation,
  useApprovePaymentMutation,
  useEditPaymentMutation,
  useGetPaymentMethodsQuery,
  useRejectPaymentMutation,
  useRemovePaymentMutation,
} from "../features/payments/paymentsApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { taka } from "./OrderDialogs";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  IconButton,
  Input,
  Select,
  Textarea,
  type BadgeTone,
} from "./ui";

const approval: Record<Payment["status"], { label: string; tone: BadgeTone }> =
  {
    pending: { label: "Waiting for approval", tone: "warning" },
    approved: { label: "Approved", tone: "success" },
    rejected: { label: "Rejected", tone: "danger" },
  };

type Action = "approve" | "reject" | "remove";

const prompts: Record<
  Action,
  { title: string; button: string; message: (payment: string) => string }
> = {
  approve: {
    title: "Approve payment",
    button: "Approve",
    message: (p) => `Approve the ${p}? It will count as paid.`,
  },
  reject: {
    title: "Reject payment",
    button: "Reject",
    message: (p) => `Reject the ${p}? It will not count as paid.`,
  },
  remove: {
    title: "Remove payment",
    button: "Remove",
    message: (p) =>
      `Remove the ${p}? Use this only if it was recorded by mistake.`,
  },
};

export function OrderPayments({
  order,
  permissions,
}: {
  order: Order;
  permissions: string[];
}) {
  const can = (code: string) => permissions.includes(code);
  /** "new" while adding */
  const [editing, setEditing] = useState<Payment | "new" | null>(null);
  const [confirming, setConfirming] = useState<{
    action: Action;
    payment: Payment;
  } | null>(null);
  const [approve, approving] = useApprovePaymentMutation();
  const [reject, rejecting] = useRejectPaymentMutation();
  const [remove, removing] = useRemovePaymentMutation();
  const open = order.status !== "cancelled";
  /** what can still be recorded: pending payments have already claimed their part */
  const room = Number(order.due) - Number(order.pending);
  const failure = approving.error ?? rejecting.error ?? removing.error;

  return (
    <Card
      title="Payments"
      className="text-[13px]"
      actions={
        can("payment.create") &&
        open &&
        room > 0 && (
          <Button
            variant="create"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => setEditing("new")}
          >
            Add payment
          </Button>
        )
      }
    >
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
        <Amount label="Total" value={order.total} />
        <Amount label="Paid" value={order.paid} tone="text-success-dark" />
        <Amount
          label="Due"
          value={order.due}
          tone={Number(order.due) > 0 ? "text-heading" : "text-ink-secondary"}
        />
        <Amount
          label="Waiting for approval"
          value={order.pending}
          tone={
            Number(order.pending) > 0 ? "text-accent-ink" : "text-ink-secondary"
          }
        />
      </dl>
      {failure && (
        <div className="mt-3">
          <Alert tone="danger">{errorMessage(failure)}</Alert>
        </div>
      )}
      {order.payments.length > 0 && (
        <ul className="mt-2 divide-y divide-line">
          {order.payments.map((payment) => {
            const name = `${payment.method_name} payment of ${taka(payment.amount)}`;
            const pending = payment.status === "pending";
            return (
              <li
                key={payment.uuid}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 font-medium text-ink">
                    {payment.method_name}
                    <Badge tone={approval[payment.status].tone}>
                      {approval[payment.status].label}
                    </Badge>
                  </span>
                  <span className="block break-words text-xs text-ink-secondary">
                    {[
                      payment.transaction_id &&
                        `TxnID ${payment.transaction_id}`,
                      payment.phone,
                      payment.note,
                      `${new Date(payment.created_at).toLocaleString()} by ${payment.created_by}`,
                      payment.reviewed_by &&
                        `${approval[payment.status].label.toLowerCase()} by ${payment.reviewed_by}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="ml-auto flex shrink-0 items-center gap-1 tabular-nums">
                  <span
                    className={
                      payment.status === "rejected"
                        ? "mr-1 text-ink-secondary line-through"
                        : "mr-1 font-medium text-ink"
                    }
                  >
                    {taka(payment.amount)}
                  </span>
                  {pending && open && can("payment.approve") && (
                    <Button
                      variant="create"
                      size="sm"
                      icon={<Check size={14} />}
                      aria-label={`Approve ${name}`}
                      onClick={() =>
                        setConfirming({ action: "approve", payment })
                      }
                    >
                      Approve
                    </Button>
                  )}
                  {pending && can("payment.reject") && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<X size={14} />}
                      aria-label={`Reject ${name}`}
                      onClick={() =>
                        setConfirming({ action: "reject", payment })
                      }
                    >
                      Reject
                    </Button>
                  )}
                  {pending && open && can("payment.edit") && (
                    <IconButton
                      label={`Edit ${name}`}
                      onClick={() => setEditing(payment)}
                    >
                      <Pencil size={15} />
                    </IconButton>
                  )}
                  {can("payment.delete") && (
                    <IconButton
                      label={`Remove ${name}`}
                      tone="danger"
                      onClick={() =>
                        setConfirming({ action: "remove", payment })
                      }
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <PaymentForm
          order={order}
          payment={editing === "new" ? undefined : editing}
          room={room}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(confirming)}
        title={confirming ? prompts[confirming.action].title : ""}
        message={
          confirming
            ? prompts[confirming.action].message(
                `${confirming.payment.method_name} payment of ${taka(confirming.payment.amount)}`,
              )
            : ""
        }
        confirmLabel={confirming ? prompts[confirming.action].button : ""}
        confirmVariant={confirming?.action === "approve" ? "create" : "danger"}
        loading={
          approving.isLoading || rejecting.isLoading || removing.isLoading
        }
        onConfirm={async () => {
          const { action, payment } = confirming!;
          const run = { approve, reject, remove }[action];
          await run({ order: order.uuid, uuid: payment.uuid });
          setConfirming(null);
        }}
        onClose={() => setConfirming(null)}
      />
    </Card>
  );
}

function Amount({
  label,
  value,
  tone = "text-ink",
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="bg-card px-3 py-2.5">
      <dt className="text-xs text-ink-secondary">{label}</dt>
      <dd className={`mt-0.5 text-[15px] font-semibold tabular-nums ${tone}`}>
        {taka(value)}
      </dd>
    </div>
  );
}

/** Without a payment it records a new one. */
function PaymentForm({
  order,
  payment,
  room,
  onClose,
}: {
  order: Order;
  payment?: Payment;
  room: number;
  onClose: () => void;
}) {
  const [add] = useAddPaymentMutation();
  const [edit] = useEditPaymentMutation();
  const methods = useGetPaymentMethodsQuery();
  // an edit may keep its method even if that was turned off since
  const choices = (methods.data ?? []).filter(
    (m) => m.is_active || m.uuid === payment?.method_uuid,
  );
  const [uuid, setUuid] = useState(payment?.method_uuid ?? "");
  const method = choices.find((m) => m.uuid === uuid);
  const most = (room + Number(payment?.amount ?? 0)).toFixed(2);

  return (
    <FormModal
      title={payment ? "Edit payment" : "Add payment"}
      submitLabel={payment ? "Save" : "Add payment"}
      variant={payment ? "primary" : "create"}
      onClose={onClose}
      onSubmit={(form) => {
        const text = formValues(
          form,
          "amount",
          "transaction_id",
          "phone",
          "note",
        );
        const body = {
          order: order.uuid,
          method_uuid: uuid,
          amount: text.amount,
          transaction_id: text.transaction_id ?? null,
          phone: text.phone ?? null,
          note: text.note ?? null,
        };
        return payment
          ? edit({ ...body, uuid: payment.uuid }).unwrap()
          : add(body).unwrap();
      }}
    >
      {!payment && (
        <p className="text-[13px] text-ink-secondary">
          It counts as paid once approved.
        </p>
      )}
      {methods.error && (
        <Alert tone="danger">{errorMessage(methods.error)}</Alert>
      )}
      {methods.data && choices.length === 0 && (
        <Alert tone="warning">
          Add a payment method first, under Orders → Payment methods.
        </Alert>
      )}
      <Select
        label="Payment method"
        required
        value={method ? uuid : ""}
        placeholder="Choose…"
        onChange={(event) => setUuid(event.target.value)}
        options={choices.map((m) => ({ value: m.uuid, label: m.name }))}
      />
      <Input
        label="Amount (৳)"
        name="amount"
        type="number"
        min="0.01"
        max={most}
        step="0.01"
        defaultValue={payment?.amount ?? most}
        required
      />
      {method && (
        <>
          <Input
            label={
              method.requires_transaction_id
                ? "Transaction ID"
                : "Transaction ID (optional)"
            }
            name="transaction_id"
            maxLength={64}
            defaultValue={payment?.transaction_id ?? ""}
            required={method.requires_transaction_id}
          />
          <Input
            label={
              method.requires_phone ? "Phone number" : "Phone number (optional)"
            }
            name="phone"
            type="tel"
            pattern="\+?\d{6,15}"
            title="Digits only, e.g. 01712345678"
            defaultValue={payment?.phone ?? ""}
            required={method.requires_phone}
          />
        </>
      )}
      <Textarea
        label="Note (optional)"
        name="note"
        maxLength={2000}
        rows={2}
        defaultValue={payment?.note ?? ""}
      />
    </FormModal>
  );
}
