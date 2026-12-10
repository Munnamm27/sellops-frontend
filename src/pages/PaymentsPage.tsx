import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Link, useOutletContext } from "react-router";
import { orderNumber, owed, shortDate, taka } from "../components/OrderDialogs";
import { PaymentForm, prompts } from "../components/OrderPayments";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, ConfirmDialog, Pagination, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetOrdersQuery, type Order, type Payment, type PaymentQueue } from "../features/orders/ordersApi";
import { useApprovePaymentMutation, useRejectPaymentMutation } from "../features/payments/paymentsApi";
import { cn } from "../lib/cn";
import { errorMessage } from "../services/errorMessage";

const tabs: Array<{ value: PaymentQueue; label: string; empty: string }> = [
  { value: "needs_approval", label: "Needs approval", empty: "No payments waiting for approval" },
  { value: "to_collect", label: "To collect", empty: "Every delivered order is paid or recorded" },
];

type Waiting = { order: Order; payment: Payment };

export function PaymentsPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const [tab, setTab] = useState<PaymentQueue>("needs_approval");
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState<(Waiting & { action: "approve" | "reject" }) | null>(null);
  const [recording, setRecording] = useState<Order | null>(null);
  const [approve, approving] = useApprovePaymentMutation();
  const [reject, rejecting] = useRejectPaymentMutation();
  const skip = !can("order.view");
  // page 1 of each queue is shared with the tab counts
  const counts = {
    needs_approval: useGetOrdersQuery({ page: 1, limit: 10, payment: "needs_approval" }, { skip }).data?.meta.totalItems,
    to_collect: useGetOrdersQuery({ page: 1, limit: 10, payment: "to_collect" }, { skip }).data?.meta.totalItems,
  };
  const orders = useGetOrdersQuery({ page, limit: 10, payment: tab }, { skip });

  if (skip) return <Alert tone="warning">You do not have permission to view payments.</Alert>;

  const rows = orders.data?.items ?? [];
  const waiting: Waiting[] = rows.flatMap((order) => order.payments.filter((p) => p.status === "pending").map((payment) => ({ order, payment })));
  const failure = approving.error ?? rejecting.error;
  const empty = tabs.find((t) => t.value === tab)!.empty;

  const orderCell = (order: Order) => (
    <span>
      <Link
        to={`/orders/${order.uuid}`}
        aria-label={`Open order ${orderNumber(order)}`}
        className="font-mono text-[12px] font-medium text-heading hover:text-brand-dark hover:underline"
      >
        {orderNumber(order)}
      </Link>
      <span className="block text-xs text-ink-secondary">{shortDate(order.created_at)}</span>
    </span>
  );
  const customerCell = (order: Order) => (
    <span>
      <span className="font-medium text-ink">{order.customer_name}</span>
      <a href={`tel:${order.customer_phone}`} className="block text-xs text-ink-secondary hover:text-ink">
        {order.customer_phone}
      </a>
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payments" description="Approve recorded payments and chase money still owed on delivered orders." />

      <nav aria-label="Payment queues" className="-mb-px flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={tab === t.value}
            onClick={() => {
              setTab(t.value);
              setPage(1);
            }}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[13px] font-medium transition",
              tab === t.value ? "border-accent text-heading" : "border-transparent text-ink-secondary hover:text-ink",
            )}
          >
            {t.label}
            {Boolean(counts[t.value]) && <Badge tone="warning">{counts[t.value]}</Badge>}
          </button>
        ))}
      </nav>

      {failure && <Alert tone="danger">{errorMessage(failure)}</Alert>}
      {orders.error ? (
        <Alert tone="danger">{errorMessage(orders.error)}</Alert>
      ) : tab === "needs_approval" ? (
        <Table<Waiting>
          loading={orders.isLoading}
          rows={waiting}
          rowKey={(row) => row.payment.uuid}
          emptyTitle={empty}
          columns={[
            { header: "Order", cell: (row) => orderCell(row.order) },
            { header: "Customer", cell: (row) => customerCell(row.order) },
            {
              header: "Payment",
              cell: ({ payment }) => (
                <span>
                  <span className="font-medium text-ink">{payment.method_name}</span>
                  <span className="block text-xs text-ink-secondary">
                    {[payment.transaction_id && `TxnID ${payment.transaction_id}`, payment.phone, payment.note].filter(Boolean).join(" · ") || "—"}
                  </span>
                </span>
              ),
            },
            {
              header: "Recorded",
              cell: ({ payment }) => (
                <span>
                  {payment.created_by}
                  <span className="block text-xs text-ink-secondary">{shortDate(payment.created_at)}</span>
                </span>
              ),
            },
            { header: "Amount", numeric: true, cell: ({ payment }) => <span className="font-medium text-ink">{taka(payment.amount)}</span> },
            {
              header: "",
              numeric: true,
              cell: (row) => {
                const name = `${row.payment.method_name} payment of ${taka(row.payment.amount)}`;
                return (
                  <span className="inline-flex gap-1">
                    {row.order.status !== "cancelled" && can("payment.approve") && (
                      <Button
                        variant="create"
                        size="sm"
                        icon={<Check size={14} />}
                        aria-label={`Approve ${name}`}
                        onClick={() => setConfirming({ ...row, action: "approve" })}
                      >
                        Approve
                      </Button>
                    )}
                    {can("payment.reject") && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<X size={14} />}
                        aria-label={`Reject ${name}`}
                        onClick={() => setConfirming({ ...row, action: "reject" })}
                      >
                        Reject
                      </Button>
                    )}
                  </span>
                );
              },
            },
          ]}
        />
      ) : (
        <Table<Order>
          loading={orders.isLoading}
          rows={rows}
          rowKey={(order) => order.uuid}
          emptyTitle={empty}
          columns={[
            { header: "Order", cell: orderCell },
            { header: "Customer", cell: customerCell },
            {
              header: "Deliver to",
              cell: (order) => (
                <span>
                  {order.district}
                  <span className="block text-xs text-ink-secondary">{order.thana}</span>
                </span>
              ),
            },
            { header: "Total", numeric: true, cell: (order) => taka(order.total) },
            {
              header: "Due",
              numeric: true,
              cell: (order) => (
                <Badge tone="warning" dot>
                  {taka(owed(order).uncollected)}
                </Badge>
              ),
            },
            {
              header: "",
              numeric: true,
              cell: (order) =>
                can("payment.create") && (
                  <Button
                    variant="create"
                    size="sm"
                    icon={<Plus size={14} />}
                    aria-label={`Record payment for order ${orderNumber(order)}`}
                    onClick={() => setRecording(order)}
                  >
                    Record payment
                  </Button>
                ),
            },
          ]}
        />
      )}
      {orders.data && orders.data.meta.totalPages > 1 && <Pagination meta={orders.data.meta} onPageChange={setPage} />}

      {recording && <PaymentForm order={recording} room={owed(recording).uncollected} onClose={() => setRecording(null)} />}
      <ConfirmDialog
        open={Boolean(confirming)}
        title={confirming ? prompts[confirming.action].title : ""}
        message={
          confirming
            ? `Order ${orderNumber(confirming.order)}: ${prompts[confirming.action].message(`${confirming.payment.method_name} payment of ${taka(confirming.payment.amount)}`)}`
            : ""
        }
        confirmLabel={confirming ? prompts[confirming.action].button : ""}
        confirmVariant={confirming?.action === "approve" ? "create" : "danger"}
        loading={approving.isLoading || rejecting.isLoading}
        onConfirm={async () => {
          const { action, order, payment } = confirming!;
          await (action === "approve" ? approve : reject)({ order: order.uuid, uuid: payment.uuid });
          setConfirming(null);
        }}
        onClose={() => setConfirming(null)}
      />
    </div>
  );
}
