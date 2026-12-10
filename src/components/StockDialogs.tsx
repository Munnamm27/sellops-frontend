import { useState } from "react";
import { useAdjustStockMutation, useGetMovementsQuery, useSetLowStockThresholdMutation, type AdjustmentType, type StockItem } from "../features/stock/stockApi";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { Alert, Badge, Input, Modal, Pagination, Select, Spinner, Textarea, type BadgeTone } from "./ui";

export const itemName = (item: StockItem) => `${item.product_name} (${item.name})`;

const kinds: Record<AdjustmentType, { label: string; quantity: string }> = {
  restock: { label: "Restock", quantity: "How many arrived" },
  damage: { label: "Damaged", quantity: "How many are damaged" },
  adjustment: { label: "Correct count", quantity: "How many you actually counted" },
};

export function AdjustStock({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const [adjust] = useAdjustStockMutation();
  const [type, setType] = useState<AdjustmentType>("restock");
  const [quantity, setQuantity] = useState("");

  const amount = Number(quantity);
  const after = type === "adjustment" ? amount : item.stock_quantity + (type === "damage" ? -amount : amount);

  return (
    <FormModal
      title="Adjust stock"
      submitLabel="Save"
      onClose={onClose}
      onSubmit={(form) =>
        adjust({ variant_uuid: item.uuid, type, quantity: amount, note: String(form.get("note")).trim() || null }).unwrap()
      }
    >
      <p className="text-[13px] text-ink-secondary">
        {itemName(item)}: {item.stock_quantity} in stock
        {item.reserved_quantity > 0 && `, ${item.reserved_quantity} reserved`}
      </p>
      <Select
        label="What happened"
        value={type}
        onChange={(event) => setType(event.target.value as AdjustmentType)}
        options={Object.entries(kinds).map(([value, kind]) => ({ value, label: kind.label }))}
      />
      <Input
        label={kinds[type].quantity}
        type="number"
        min={type === "adjustment" ? 0 : 1}
        max={type === "damage" ? item.available : 1000000000}
        step={1}
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
        hint={quantity && after >= 0 ? `Stock will be ${after}.` : undefined}
        required
      />
      <Textarea label={type === "restock" ? "Note (optional)" : "Reason"} name="note" maxLength={500} required={type !== "restock"} />
    </FormModal>
  );
}

export function LowStockWarning({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const [save] = useSetLowStockThresholdMutation();
  return (
    <FormModal
      title="Low-stock warning"
      submitLabel="Save"
      onClose={onClose}
      onSubmit={(form) => save({ uuid: item.uuid, low_stock_threshold: Number(form.get("threshold")) }).unwrap()}
    >
      <p className="text-[13px] text-ink-secondary">{itemName(item)}</p>
      <Input label="Warn when available stock is at or below" name="threshold" type="number" min={0} max={1000000000} step={1} defaultValue={item.low_stock_threshold} required />
    </FormModal>
  );
}

const types: Record<string, { label: string; tone: BadgeTone }> = {
  opening: { label: "Opening", tone: "neutral" },
  restock: { label: "Restock", tone: "success" },
  damage: { label: "Damaged", tone: "danger" },
  adjustment: { label: "Correction", tone: "warning" },
  sale: { label: "Sold", tone: "info" },
  return: { label: "Returned", tone: "purple" },
};

/** Without an item, the history of everything. */
export function StockHistory({ item, onClose }: { item?: StockItem; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const { data, error } = useGetMovementsQuery({ page, limit: 8, ...(item && { variant_uuid: item.uuid }) });

  return (
    <Modal open onClose={onClose} title={item ? `History: ${itemName(item)}` : "Stock history"}>
      {error && <Alert tone="danger">{errorMessage(error)}</Alert>}
      {!data && !error && <Spinner />}
      {data?.items.length === 0 && <p className="text-[13px] text-ink-secondary">No changes yet.</p>}
      <ul className="divide-y divide-line text-[13px]">
        {data?.items.map((movement) => (
          <li key={movement.uuid} className="flex items-start justify-between gap-3 py-2.5">
            <div>
              {!item && (
                <p className="font-medium text-heading">
                  {movement.product_name} ({movement.variant_name})
                </p>
              )}
              <p className="flex items-center gap-2">
                <Badge tone={types[movement.type]?.tone ?? "neutral"}>{types[movement.type]?.label ?? movement.type}</Badge>
                {movement.note}
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {new Date(movement.created_at).toLocaleString()}
                {movement.created_by && ` · ${movement.created_by}`}
              </p>
            </div>
            <p className="shrink-0 text-right tabular-nums">
              <span className="font-medium text-heading">
                {movement.quantity > 0 && "+"}
                {movement.quantity}
              </span>
              <span className="block text-xs text-ink-secondary">now {movement.balance_after}</span>
            </p>
          </li>
        ))}
      </ul>
      {data && data.meta.totalPages > 1 && (
        <div className="mt-3">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}
    </Modal>
  );
}
