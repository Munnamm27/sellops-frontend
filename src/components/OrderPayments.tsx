import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Order } from "../features/orders/ordersApi";
import { useAddPaymentMutation, useGetPaymentMethodsQuery, useRemovePaymentMutation } from "../features/payments/paymentsApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { paymentStatuses, taka } from "./OrderDialogs";
import { Alert, Badge, Button, Card, ConfirmDialog, IconButton, Input, Select, Textarea } from "./ui";

export function OrderPayments({ order, permissions }: { order: Order; permissions: string[] }) {
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Order["payments"][number] | null>(null);
  const [remove, removing] = useRemovePaymentMutation();
  const canAdd = permissions.includes("payment.create") && order.status !== "cancelled" && Number(order.due) > 0;

  return (
    <Card
      title="Payments"
      className="text-[13px] lg:col-span-2"
      actions={
        canAdd && (
          <Button variant="create" size="sm" icon={<Plus size={14} />} onClick={() => setAdding(true)}>
            Add payment
          </Button>
        )
      }
    >
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Badge tone={paymentStatuses[order.payment_status].tone} dot>
          {paymentStatuses[order.payment_status].label}
        </Badge>
        <span>Paid {taka(order.paid)}</span>
        <span className="font-semibold text-heading">Due {taka(order.due)}</span>
      </p>
      {removing.error && <Alert tone="danger">{errorMessage(removing.error)}</Alert>}
      {order.payments.length > 0 && (
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {order.payments.map((payment) => (
            <li key={payment.uuid} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                {payment.method_name}
                <span className="block break-words text-xs text-ink-secondary">
                  {[
                    payment.transaction_id && `TxnID ${payment.transaction_id}`,
                    payment.phone,
                    payment.note,
                    `${new Date(payment.created_at).toLocaleString()} by ${payment.created_by}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 tabular-nums">
                {taka(payment.amount)}
                {permissions.includes("payment.delete") && (
                  <IconButton label={`Remove payment of ${taka(payment.amount)}`} tone="danger" onClick={() => setDeleting(payment)}>
                    <Trash2 size={15} />
                  </IconButton>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {adding && <AddPayment order={order} onClose={() => setAdding(false)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove payment"
        message={deleting ? `Remove the ${deleting.method_name} payment of ${taka(deleting.amount)}? Use this only if it was recorded by mistake.` : ""}
        confirmLabel="Remove"
        loading={removing.isLoading}
        onConfirm={async () => {
          await remove({ order: order.uuid, uuid: deleting!.uuid });
          setDeleting(null);
        }}
        onClose={() => setDeleting(null)}
      />
    </Card>
  );
}

function AddPayment({ order, onClose }: { order: Order; onClose: () => void }) {
  const [add] = useAddPaymentMutation();
  const methods = useGetPaymentMethodsQuery();
  const active = (methods.data ?? []).filter((method) => method.is_active);
  const [uuid, setUuid] = useState("");
  const method = active.find((m) => m.uuid === uuid);

  return (
    <FormModal
      title="Add payment"
      submitLabel="Add payment"
      variant="create"
      onClose={onClose}
      onSubmit={(form) => {
        const text = formValues(form, "amount", "transaction_id", "phone", "note");
        return add({
          order: order.uuid,
          method_uuid: uuid,
          amount: text.amount,
          transaction_id: text.transaction_id ?? null,
          phone: text.phone ?? null,
          note: text.note ?? null,
        }).unwrap();
      }}
    >
      {methods.error && <Alert tone="danger">{errorMessage(methods.error)}</Alert>}
      {methods.data && active.length === 0 && <Alert tone="warning">Add a payment method first, under Orders → Payment methods.</Alert>}
      <Select
        label="Payment method"
        required
        value={uuid}
        placeholder="Choose…"
        onChange={(event) => setUuid(event.target.value)}
        options={active.map((m) => ({ value: m.uuid, label: m.name }))}
      />
      <Input label="Amount (৳)" name="amount" type="number" min="0.01" max={order.due} step="0.01" defaultValue={order.due} required />
      {method && (
        <>
          <Input
            label={method.requires_transaction_id ? "Transaction ID" : "Transaction ID (optional)"}
            name="transaction_id"
            maxLength={64}
            required={method.requires_transaction_id}
          />
          <Input
            label={method.requires_phone ? "Phone number" : "Phone number (optional)"}
            name="phone"
            type="tel"
            pattern="\+?\d{6,15}"
            title="Digits only, e.g. 01712345678"
            required={method.requires_phone}
          />
        </>
      )}
      <Textarea label="Note (optional)" name="note" maxLength={2000} rows={2} />
    </FormModal>
  );
}
