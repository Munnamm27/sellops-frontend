import { ArrowLeft, CalendarClock, Check, CircleX, Clock, MapPin, Phone, Plus, StickyNote, TriangleAlert, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { OrderPayments, PaymentForm } from "../components/OrderPayments";
import { dayDate, orderNumber, owed, paymentStatuses, shortDate, statuses, taka, Totals } from "../components/OrderDialogs";
import { Alert, Badge, Button, Card, ConfirmDialog, Spinner } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetOrderQuery, useSetOrderStatusMutation, type Order, type OrderStatus } from "../features/orders/ordersApi";
import { cn } from "../lib/cn";
import { errorMessage } from "../services/errorMessage";

/** the normal path of an order; cancelled leaves it */
const flow: OrderStatus[] = ["placed", "confirmed", "send_to_delivery", "delivered"];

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
  const [adding, setAdding] = useState(false);

  if (!canView) return <Alert tone="warning">You do not have permission to view orders.</Alert>;

  const back = (
    <Link to="/orders" className="inline-flex items-center gap-1.5 self-start text-[13px] text-ink-secondary hover:text-ink">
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

  // only the moves this order allows and this user may make; cancel first so the main step sits on the right
  const steps = order.next_statuses
    .flatMap((next) => {
      const step = statuses[next].step;
      return step && me.permissions.includes(step.permission) ? [{ next, ...step }] : [];
    })
    .sort((a, b) => Number(b.next === "cancelled") - Number(a.next === "cancelled"));

  const asked = steps.find((step) => step.next === asking);
  const unpaid = Number(order.due);
  // with cash on delivery the money often comes in after delivery, so this warns instead of blocking
  const message = asked?.next === "delivered" && unpaid > 0 ? `${taka(unpaid)} has not been paid yet. ${asked.confirm}` : (asked?.confirm ?? "");
  const { due, uncollected } = owed(order);
  const canAdd = me.permissions.includes("payment.create");

  return (
    <div className="flex flex-col gap-6">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-heading">Order {orderNumber(order)}</h1>
            <Badge tone={statuses[order.status].tone} dot>
              {statuses[order.status].label}
            </Badge>
            <Badge tone={paymentStatuses[order.payment_status].tone}>{paymentStatuses[order.payment_status].label}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Taken {shortDate(order.created_at)} by {order.created_by}
          </p>
        </div>
        {steps.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {steps.map(({ next, button }) => (
              <Button key={next} variant={next === "cancelled" ? "outline" : "primary"} disabled={change.isLoading} onClick={() => setAsking(next)}>
                {button}
              </Button>
            ))}
          </div>
        )}
      </div>

      {change.error && <Alert tone="danger">{errorMessage(change.error)}</Alert>}
      <ConfirmDialog
        open={Boolean(asked)}
        title={asked?.button ?? ""}
        message={message}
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

      {due > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-accent-border bg-accent-tint px-4 py-3 text-[13px] text-accent-ink"
        >
          {uncollected > 0 ? <TriangleAlert size={16} aria-hidden /> : <Clock size={16} aria-hidden />}
          <span className="flex-1">
            {uncollected > 0 ? (
              <>
                Delivered, but <strong>{taka(uncollected)}</strong> is not collected yet.
              </>
            ) : (
              <>
                Delivered. <strong>{taka(due)}</strong> is paid but waiting for approval.
              </>
            )}
          </span>
          {uncollected > 0 && canAdd && (
            <Button size="sm" icon={<Plus size={14} />} onClick={() => setAdding(true)}>
              Record payment
            </Button>
          )}
        </div>
      )}
      {adding && <PaymentForm order={order} room={uncollected} onClose={() => setAdding(false)} />}

      <Progress status={order.status} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-6">
          <Card title="Items">
            <ul className="mb-3 divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.uuid} className="flex items-center gap-3 py-3 text-[13px]">
                  <span className="flex h-7 min-w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface px-1.5 text-xs font-medium tabular-nums text-ink-secondary">
                    {item.quantity}×
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink">{item.product_name}</span>
                    <span className="block text-xs text-ink-secondary">
                      {item.variant_name} · {taka(item.unit_price)} each
                    </span>
                  </span>
                  <span className="font-medium tabular-nums text-ink">{taka(item.line_total)}</span>
                </li>
              ))}
            </ul>
            <Totals subtotal={order.subtotal} charge={order.delivery_charge} total={order.total} />
          </Card>

          <OrderPayments order={order} permissions={me.permissions} />
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Customer">
            <Detail icon={<UserRound size={15} />}>
              <span className="font-medium text-ink">{order.customer_name}</span>
            </Detail>
            <Detail icon={<Phone size={15} />}>
              <a href={`tel:${order.customer_phone}`} className="text-brand-dark hover:underline">
                {order.customer_phone}
              </a>
            </Detail>
          </Card>
          <Card title="Delivery">
            <Detail icon={<MapPin size={15} />}>
              <span className="whitespace-pre-line">{order.address}</span>
              <span className="block text-ink-secondary">
                {order.thana}, {order.district}
              </span>
            </Detail>
            <Detail icon={<CalendarClock size={15} />}>
              Estimated delivery <span className="font-medium text-ink">{dayDate(order.estimated_delivery_date)}</span>
            </Detail>
            {order.note && (
              <Detail icon={<StickyNote size={15} />}>
                <span className="whitespace-pre-line text-ink-secondary">{order.note}</span>
              </Detail>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex gap-2.5 py-1 text-[13px]">
      <span className="mt-0.5 shrink-0 text-muted" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

function Progress({ status }: { status: Order["status"] }) {
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-danger-border bg-danger-tint px-4 py-3 text-[13px] text-danger-dark">
        <CircleX size={16} aria-hidden /> This order was cancelled.
      </div>
    );
  }
  const current = flow.indexOf(status);
  return (
    <ol aria-label="Order progress" className="grid grid-cols-4 rounded-xl border border-line bg-card px-2 py-4 shadow-card sm:px-4">
      {flow.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step} aria-current={index === current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {index > 0 && (
              <span
                className={cn("absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2", index <= current ? "bg-accent" : "bg-line")}
                aria-hidden
              />
            )}
            <span
              className={cn(
                "relative z-10 flex size-6 items-center justify-center rounded-full border-2 text-[11px] font-semibold",
                done ? "border-accent bg-accent text-navy-deep" : "border-line-strong bg-card text-muted",
                index === current && "ring-4 ring-accent/20",
              )}
              aria-hidden
            >
              {index < current || status === "delivered" ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span className={cn("text-xs", done ? "font-medium text-ink" : "text-ink-secondary")}>{statuses[step].label}</span>
          </li>
        );
      })}
    </ol>
  );
}
