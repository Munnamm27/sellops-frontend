import { useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { Alert, Button, Input, Spinner } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetDeliveryChargesQuery, useSetDeliveryChargesMutation } from "../features/orders/ordersApi";
import { errorMessage } from "../services/errorMessage";

const money = { type: "number", min: 0, max: 1000000, step: "0.01" } as const;

export function DeliveryChargesPage() {
  const me = useOutletContext<Me>();
  const canView = me.permissions.includes("order.view");
  const canEdit = me.permissions.includes("delivery_charge.update");
  const charges = useGetDeliveryChargesQuery(undefined, { skip: !canView });
  const [save, saving] = useSetDeliveryChargesMutation();
  /** only what was typed and not yet saved; "" means remove */
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("");

  if (!canView) return <Alert tone="warning">You do not have permission to view delivery charges.</Alert>;
  if (charges.error) return <Alert tone="danger">{errorMessage(charges.error)}</Alert>;
  if (!charges.data) return <Spinner />;

  const field = (key: string, saved: string | null) => ({
    ...money,
    disabled: !canEdit,
    value: edits[key] ?? saved ?? "",
    onChange: (event: { target: { value: string } }) => setEdits({ ...edits, [key]: event.target.value }),
  });
  const changed = Object.keys(edits).length;
  const fallback = charges.data.default_charge;

  return (
    <form
      className="flex flex-col gap-6"
      // rows hidden by the filter are not checked by the browser; the server checks everything
      onSubmit={async (event) => {
        event.preventDefault();
        const body = Object.fromEntries(Object.entries(edits).map(([key, value]) => [key, value === "" ? null : value]));
        const result = await save(body);
        if (!("error" in result)) setEdits({});
      }}
    >
      <PageHeader
        title="Delivery charges"
        description="Added to each order by its district. Changing a charge does not change orders already placed."
        action={
          canEdit && (
            <Button type="submit" disabled={!changed} loading={saving.isLoading}>
              Save changes
            </Button>
          )
        }
      />
      {saving.error && <Alert tone="danger">{errorMessage(saving.error)}</Alert>}
      {saving.isSuccess && !changed && <Alert tone="success">Saved.</Alert>}

      <div className="max-w-xs">
        <Input label="All other districts (৳)" hint="Used when a district below is left empty." {...field("default", fallback)} />
      </div>

      <div className="max-w-xs">
        <Input
          label="Find a district"
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {charges.data.districts
          .filter((entry) => entry.district.toLowerCase().includes(filter.trim().toLowerCase()))
          .map((entry) => (
            <Input
              key={entry.district}
              label={`${entry.district} (৳)`}
              placeholder={fallback ? `Default ${fallback}` : "Not set"}
              {...field(entry.district, entry.charge)}
            />
          ))}
      </div>
    </form>
  );
}
