import type { Order, OrderStatus, PaymentStatus } from "../features/orders/ordersApi";
import type { BadgeTone } from "./ui";

/** `step` is how an order gets into this status: the button, its endpoint and the permission it needs. */
type StatusInfo = { label: string; tone: BadgeTone; step?: { button: string; endpoint: string; permission: string; confirm: string } };

export const statuses: Record<OrderStatus, StatusInfo> = {
  placed: { label: "Placed", tone: "info" },
  confirmed: {
    label: "Confirmed",
    tone: "purple",
    step: { button: "Confirm order", endpoint: "confirm", permission: "order.confirm", confirm: "Mark this order as confirmed?" },
  },
  send_to_delivery: {
    label: "Sent to delivery",
    tone: "warning",
    step: {
      button: "Send to delivery",
      endpoint: "send-to-delivery",
      permission: "order.send_to_delivery",
      confirm: "Send this order to delivery? Its items will be taken out of stock.",
    },
  },
  delivered: {
    label: "Delivered",
    tone: "success",
    step: {
      button: "Mark delivered",
      endpoint: "deliver",
      permission: "order.deliver",
      confirm: "Mark this order as delivered? This cannot be undone.",
    },
  },
  cancelled: {
    label: "Cancelled",
    tone: "danger",
    step: {
      button: "Cancel order",
      endpoint: "cancel",
      permission: "order.cancel",
      confirm: "Cancel this order? Its items go back into available stock. This cannot be undone.",
    },
  },
};

export const paymentStatuses: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  partial: { label: "Part paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
};

export const taka = (amount: string | number) => `৳${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const orderNumber = (order: Order) => `#${order.uuid.slice(0, 8).toUpperCase()}`;

/** what a delivered order still owes; `uncollected` is the part with no payment recorded, the rest waits for approval */
export const owed = (order: Order) => {
  const due = order.status === "delivered" ? Number(order.due) : 0;
  return { due, uncollected: Math.max(due - Number(order.pending), 0) };
};

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

// a date without a time: read as local midnight, so it never shifts a day across time zones
export const dayDate = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function Totals({ subtotal, charge, total }: { subtotal: string | number; charge: string | null; total: string | number }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-3 text-[13px] tabular-nums">
      <dt className="text-ink-secondary">Subtotal</dt>
      <dd className="text-right">{taka(subtotal)}</dd>
      <dt className="text-ink-secondary">Delivery charge</dt>
      <dd className="text-right">{charge === null ? "—" : taka(charge)}</dd>
      <dt className="font-semibold text-heading">Total</dt>
      <dd className="text-right font-semibold text-heading">{taka(total)}</dd>
    </dl>
  );
}
