import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useCreateOrderMutation, useGetDeliveryChargesQuery, useGetOrderQuery, useSetOrderStatusMutation, type Order, type OrderStatus } from "../features/orders/ordersApi";
import { useGetProductsQuery } from "../features/products/productsApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { Alert, Badge, Button, IconButton, Input, Modal, Select, Spinner, Textarea, type BadgeTone } from "./ui";

export const statuses: Record<OrderStatus, { label: string; action: string; tone: BadgeTone }> = {
  placed: { label: "Placed", action: "Mark placed", tone: "info" },
  confirmed: { label: "Confirmed", action: "Confirm order", tone: "purple" },
  send_to_delivery: { label: "Sent to delivery", action: "Send to delivery", tone: "warning" },
  delivered: { label: "Delivered", action: "Mark delivered", tone: "success" },
  cancelled: { label: "Cancelled", action: "Cancel order", tone: "danger" },
};

export const taka = (amount: string | number) =>
  `৳${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const orderNumber = (order: Order) => `#${order.uuid.slice(0, 8).toUpperCase()}`;

type Line = { uuid: string; label: string; price: number; available: number; quantity: string };

export function NewOrder({ onClose }: { onClose: () => void }) {
  const [create] = useCreateOrderMutation();
  const charges = useGetDeliveryChargesQuery();
  const [search, setSearch] = useState("");
  // shortcut: lists the first 100 matches, the search box narrows them
  const products = useGetProductsQuery({ page: 1, limit: 100, ...(search.trim() && { search: search.trim() }) });
  const [lines, setLines] = useState<Line[]>([]);
  const [district, setDistrict] = useState("");

  const choices: Line[] = (products.data?.items ?? [])
    .filter((product) => product.is_active)
    .flatMap((product) =>
      product.variants.map((variant) => ({
        uuid: variant.uuid,
        label: `${product.name} (${variant.name})`,
        price: Number(variant.final_price),
        available: variant.stock_quantity - variant.reserved_quantity,
        quantity: "1",
      })),
    )
    .filter((choice) => choice.available > 0 && !lines.some((line) => line.uuid === choice.uuid));

  const own = charges.data?.districts.find((entry) => entry.district === district)?.charge;
  const charge = district ? (own ?? charges.data?.default_charge ?? null) : null;
  const subtotal = lines.reduce((sum, line) => sum + line.price * Number(line.quantity), 0);

  return (
    <FormModal
      title="New order"
      submitLabel="Place order"
      variant="create"
      onClose={onClose}
      onSubmit={async (form) => {
        if (lines.length === 0) throw { data: { detail: "Add at least one item" } };
        const text = formValues(form, "customer_name", "customer_phone", "thana", "address", "note");
        await create({
          customer_name: text.customer_name,
          customer_phone: text.customer_phone,
          district,
          thana: text.thana,
          address: text.address,
          note: text.note ?? null,
          items: lines.map((line) => ({ variant_uuid: line.uuid, quantity: Number(line.quantity) })),
        }).unwrap();
      }}
    >
      {(products.error || charges.error) && <Alert tone="danger">{errorMessage(products.error ?? charges.error)}</Alert>}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[13px] font-semibold text-heading">Items</legend>
        <Input
          label="Find a product"
          type="search"
          value={search}
          maxLength={100}
          onChange={(event) => setSearch(event.target.value)}
          // Enter here must not place the order
          onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        />
        <Select
          label="Add an item"
          value=""
          placeholder={choices.length ? "Choose…" : "Nothing available"}
          onChange={(event) => {
            const choice = choices.find((c) => c.uuid === event.target.value);
            if (choice) setLines([...lines, choice]);
          }}
          options={choices.map((c) => ({ value: c.uuid, label: `${c.label} · ${taka(c.price)} · ${c.available} available` }))}
        />
        {lines.map((line) => (
          <div key={line.uuid} className="flex items-end gap-2">
            <p className="min-w-0 flex-1 text-[13px]">
              {line.label}
              <span className="block text-xs text-ink-secondary">
                {taka(line.price)} each · {line.available} available
              </span>
            </p>
            <div className="w-20">
              <Input
                label="Qty"
                aria-label={`Quantity of ${line.label}`}
                type="number"
                min={1}
                max={Math.min(line.available, 10000)}
                step={1}
                required
                value={line.quantity}
                onChange={(event) => setLines(lines.map((l) => (l.uuid === line.uuid ? { ...l, quantity: event.target.value } : l)))}
              />
            </div>
            <IconButton label={`Remove ${line.label}`} onClick={() => setLines(lines.filter((l) => l.uuid !== line.uuid))}>
              <Trash2 size={15} />
            </IconButton>
          </div>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[13px] font-semibold text-heading">Customer and delivery</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Customer name" name="customer_name" maxLength={100} required />
          <Input label="Phone" name="customer_phone" type="tel" pattern="\+?\d{6,15}" title="Digits only, e.g. 01712345678" required />
          <Select
            label="District"
            required
            value={district}
            placeholder="Choose…"
            onChange={(event) => setDistrict(event.target.value)}
            options={(charges.data?.districts ?? []).map((entry) => ({ value: entry.district, label: entry.district }))}
          />
          <Input label="Thana" name="thana" maxLength={100} required />
        </div>
        <Textarea label="Full address" name="address" minLength={5} maxLength={500} required />
        <Textarea label="Note (optional)" name="note" maxLength={2000} rows={2} />
      </fieldset>

      {district && charges.data && charge === null && (
        <Alert tone="warning">No delivery charge is set for {district}. Set it under Orders → Delivery charges.</Alert>
      )}
      <Totals subtotal={subtotal} charge={charge} total={subtotal + Number(charge ?? 0)} />
    </FormModal>
  );
}

function Totals({ subtotal, charge, total }: { subtotal: string | number; charge: string | null; total: string | number }) {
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

export function OrderDetails({ uuid, canUpdate, onClose }: { uuid: string; canUpdate: boolean; onClose: () => void }) {
  const { data: order, error } = useGetOrderQuery(uuid);
  const [setStatus, change] = useSetOrderStatusMutation();
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  return (
    <Modal open onClose={onClose} title={order ? `Order ${orderNumber(order)}` : "Order"}>
      {error && <Alert tone="danger">{errorMessage(error)}</Alert>}
      {!order && !error && <Spinner />}
      {order && (
        <div className="flex flex-col gap-4 text-[13px]">
          <p className="flex flex-wrap items-center gap-2 text-ink-secondary">
            <Badge tone={statuses[order.status].tone} dot>
              {statuses[order.status].label}
            </Badge>
            {new Date(order.created_at).toLocaleString()} · taken by {order.created_by}
          </p>
          <div>
            <p className="font-medium text-heading">
              {order.customer_name} · <a href={`tel:${order.customer_phone}`}>{order.customer_phone}</a>
            </p>
            <p className="whitespace-pre-line">{order.address}</p>
            <p className="text-ink-secondary">
              {order.thana}, {order.district}
            </p>
            {order.note && <p className="mt-1 text-ink-secondary">Note: {order.note}</p>}
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {order.items.map((item) => (
              <li key={item.uuid} className="flex justify-between gap-3 py-2">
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
          {change.error && <Alert tone="danger">{errorMessage(change.error)}</Alert>}
          {confirmingCancel && order.next_statuses.includes("cancelled") && (
            <Alert tone="warning">Cancel this order? Its items go back into available stock. This cannot be undone.</Alert>
          )}
          {canUpdate && order.next_statuses.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {order.next_statuses.map((next) => (
                <Button
                  key={next}
                  variant={next === "cancelled" ? (confirmingCancel ? "danger" : "outline") : "primary"}
                  disabled={change.isLoading}
                  onClick={() => {
                    if (next === "cancelled" && !confirmingCancel) return setConfirmingCancel(true);
                    setConfirmingCancel(false);
                    setStatus({ uuid: order.uuid, status: next });
                  }}
                >
                  {next === "cancelled" && confirmingCancel ? "Yes, cancel it" : statuses[next].action}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
