import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { OrderPayments } from "../components/OrderPayments";
import { orderNumber, statuses, taka, Totals } from "../components/OrderDialogs";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, Card, ConfirmDialog, Spinner } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetOrderQuery, useSetOrderStatusMutation, type OrderStatus } from "../features/orders/ordersApi";
import { errorMessage } from "../services/errorMessage";

export function OrderPage() {
  const { uuid = "" } = useParams();
  // a new key per order, so one order's dialog or error never shows on another
  return <OrderView key={uuid} uuid={uuid} />;
}

function OrderView({ uuid }: { uuid: string }) {
  const me = useOutletContext<Me>();
  const canView = me.permissions.includes("order.view");
  const { data: order, error } = useGetOrderQuery(uuid, { skip: !canView });
  const [setStatus, change] = useSetOrderStatusMutation();
  /** the status the user is being asked about */
  const [asking, setAsking] = useState<OrderStatus | null>(null);

  if (!canView) return <Alert tone="warning">You do not have permission to view orders.</Alert>;

  const back = (
    <Link to="/orders" className="inline-flex items-center gap-1.5 self-start text-[13px] text-ink-secondary hover:text-brand-dark">
      <ArrowLeft size={14} aria-hidden /> All orders
    </Link>
  );

  if (!order) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        {error ? <Alert tone="danger">{errorMessage(error)}</Alert> : <Spinner />}
      </div>
    );
  }

  // only the moves this order allows and this user may make
  const steps = order.next_statuses.flatMap((next) => {
    const step = statuses[next].step;
    return step && me.permissions.includes(step.permission) ? [{ next, ...step }] : [];
  });

  const asked = steps.find((step) => step.next === asking);

  return (
    <div className="flex flex-col gap-6">
      {back}
      <PageHeader
        title={`Order ${orderNumber(order)}`}
        description={`${new Date(order.created_at).toLocaleString()} · taken by ${order.created_by}`}
        action={
          <Badge tone={statuses[order.status].tone} dot>
            {statuses[order.status].label}
          </Badge>
        }
      />

      {change.error && <Alert tone="danger">{errorMessage(change.error)}</Alert>}
      {steps.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {steps.map(({ next, button }) => (
            <Button key={next} variant={next === "cancelled" ? "outline" : "primary"} disabled={change.isLoading} onClick={() => setAsking(next)}>
              {button}
            </Button>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(asked)}
        title={asked?.button ?? ""}
        message={asked?.confirm ?? ""}
        confirmLabel={asked?.next === "cancelled" ? "Yes, cancel it" : asked?.button}
        confirmVariant={asked?.next === "cancelled" ? "danger" : "primary"}
        // "Cancel" would be ambiguous next to "cancel the order"
        cancelLabel="Go back"
        loading={change.isLoading}
        onConfirm={async () => {
          await setStatus({ uuid: order.uuid, action: asked!.endpoint });
          setAsking(null);
        }}
        onClose={() => setAsking(null)}
      />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card title="Items" className="text-[13px] lg:col-span-2">
          <ul className="mb-3 divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.uuid} className="flex justify-between gap-3 py-2.5">
                <span>
                  {item.product_name} ({item.variant_name})
                  <span className="block text-xs text-ink-secondary">
                    {item.quantity} × {taka(item.unit_price)}
                  </span>
                </span>
                <span className="tabular-nums">{taka(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <Totals subtotal={order.subtotal} charge={order.delivery_charge} total={order.total} />
        </Card>

        <Card title="Customer and delivery" className="text-[13px] lg:row-span-2">
          <p className="font-medium text-heading">{order.customer_name}</p>
          <p>
            <a href={`tel:${order.customer_phone}`} className="text-brand-dark hover:underline">
              {order.customer_phone}
            </a>
          </p>
          <p className="mt-3 whitespace-pre-line">{order.address}</p>
          <p className="text-ink-secondary">
            {order.thana}, {order.district}
          </p>
          {order.note && <p className="mt-3 text-ink-secondary">Note: {order.note}</p>}
        </Card>

        <OrderPayments order={order} permissions={me.permissions} />
      </div>
    </div>
  );
}
