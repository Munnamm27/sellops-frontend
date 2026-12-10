import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { FormModal } from "../components/FormModal";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, ConfirmDialog, IconButton, Input, Switch, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import {
  useCreatePaymentMethodMutation,
  useDeletePaymentMethodMutation,
  useGetPaymentMethodsQuery,
  useUpdatePaymentMethodMutation,
  type PaymentMethod,
} from "../features/payments/paymentsApi";
import { errorMessage } from "../services/errorMessage";

const required = (method: PaymentMethod) =>
  [method.requires_transaction_id && "Transaction ID", method.requires_phone && "Phone number"].filter(Boolean).join(", ") || "Nothing";

export function PaymentMethodsPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const methods = useGetPaymentMethodsQuery(undefined, { skip: !can("order.view") });
  const [remove, removing] = useDeletePaymentMethodMutation();
  /** "new" while adding */
  const [editing, setEditing] = useState<PaymentMethod | "new" | null>(null);
  const [deleting, setDeleting] = useState<PaymentMethod | null>(null);
  const [failure, setFailure] = useState("");

  if (!can("order.view")) return <Alert tone="warning">You do not have permission to view payment methods.</Alert>;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Payment methods"
        description="How customers pay you, and what to write down for each."
        action={
          can("payment_method.create") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setEditing("new")}>
              Add method
            </Button>
          )
        }
      />
      {failure && <Alert tone="danger">{failure}</Alert>}
      {methods.error ? (
        <Alert tone="danger">{errorMessage(methods.error)}</Alert>
      ) : (
        <Table<PaymentMethod>
          loading={methods.isLoading}
          rows={methods.data ?? []}
          rowKey={(method) => method.uuid}
          emptyTitle="No payment methods yet"
          columns={[
            { header: "Name", cell: (method) => method.name },
            { header: "Required when paying", cell: required },
            {
              header: "Status",
              cell: (method) => (
                <Badge tone={method.is_active ? "success" : "neutral"} dot>
                  {method.is_active ? "On" : "Off"}
                </Badge>
              ),
            },
            {
              header: "Actions",
              numeric: true,
              cell: (method) => (
                <span className="flex justify-end gap-1">
                  {can("payment_method.update") && (
                    <IconButton label={`Edit ${method.name}`} onClick={() => setEditing(method)}>
                      <Pencil size={15} />
                    </IconButton>
                  )}
                  {can("payment_method.delete") && (
                    <IconButton label={`Delete ${method.name}`} tone="danger" onClick={() => setDeleting(method)}>
                      <Trash2 size={15} />
                    </IconButton>
                  )}
                </span>
              ),
            },
          ]}
        />
      )}

      {editing && <MethodForm method={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete payment method"
        message={`Delete ${deleting?.name}? Payments already made with it are kept.`}
        loading={removing.isLoading}
        onConfirm={async () => {
          setFailure("");
          try {
            await remove(deleting!.uuid).unwrap();
          } catch (error) {
            setFailure(errorMessage(error));
          }
          setDeleting(null);
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function MethodForm({ method, onClose }: { method?: PaymentMethod; onClose: () => void }) {
  const [create] = useCreatePaymentMethodMutation();
  const [update] = useUpdatePaymentMethodMutation();
  return (
    <FormModal
      title={method ? "Edit payment method" : "New payment method"}
      submitLabel={method ? "Save" : "Add method"}
      variant={method ? "primary" : "create"}
      onClose={onClose}
      onSubmit={(form) => {
        const body = {
          name: String(form.get("name")).trim(),
          requires_transaction_id: form.has("requires_transaction_id"),
          requires_phone: form.has("requires_phone"),
          is_active: form.has("is_active"),
        };
        return method ? update({ uuid: method.uuid, ...body }).unwrap() : create(body).unwrap();
      }}
    >
      <Input label="Name" name="name" placeholder="e.g. bKash, Nagad, Cash" defaultValue={method?.name} maxLength={100} required />
      <Switch label="Transaction ID is required" name="requires_transaction_id" defaultChecked={method?.requires_transaction_id} />
      <Switch label="Phone number is required" name="requires_phone" defaultChecked={method?.requires_phone} />
      <Switch label="Available for new payments" name="is_active" defaultChecked={method?.is_active ?? true} />
    </FormModal>
  );
}
