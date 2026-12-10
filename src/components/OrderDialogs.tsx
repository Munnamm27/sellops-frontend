import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useCreateOrderMutation, useGetDeliveryChargesQuery, type Order, type OrderStatus, type PaymentStatus } from "../features/orders/ordersApi";
import { useGetProductsQuery } from "../features/products/productsApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { Alert, IconButton, Input, Select, Textarea, type BadgeTone } from "./ui";

/** `step` is how an order gets into this status: the button, its endpoint and the permission it needs. */
type StatusInfo = { label: string; tone: BadgeTone; step?: { button: string; endpoint: string; permission: string; confirm: string } };

export const statuses: Record<OrderStatus, StatusInfo> = {
  placed: { label: "Placed", tone: "info" },
  confirmed: { label: "Confirmed", tone: "purple", step: { button: "Confirm order", endpoint: "confirm", permission: "order.confirm", confirm: "Mark this order as confirmed?" } },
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
  delivered: { label: "Delivered", tone: "success", step: { button: "Mark delivered", endpoint: "deliver", permission: "order.deliver", confirm: "Mark this order as delivered? This cannot be undone." } },
  cancelled: { label: "Cancelled", tone: "danger", step: { button: "Cancel order", endpoint: "cancel", permission: "order.cancel", confirm: "Cancel this order? Its items go back into available stock. This cannot be undone." } },
};

export const paymentStatuses: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  partial: { label: "Part paid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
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
