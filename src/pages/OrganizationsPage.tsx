import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { FormModal } from "../components/FormModal";
import { OrganizationFields, organizationValues } from "../components/OrganizationFields";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, ConfirmDialog, IconButton, Input, Modal, Pagination, Spinner, Switch, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import {
  useCreateOrganizationMutation,
  useDeleteOrganizationMutation,
  useGetOrganizationQuery,
  useGetOrganizationsQuery,
  useUpdateOrganizationMutation,
  type Organization,
} from "../features/organizations/organizationsApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";

export function OrganizationsPage() {
  const me = useOutletContext<Me>();
  const [page, setPage] = useState(1);
  const organizations = useGetOrganizationsQuery({ page, limit: 10 }, { skip: !me.is_superadmin });
  const [remove, { isLoading: removing }] = useDeleteOrganizationMutation();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  const [failure, setFailure] = useState("");

  if (!me.is_superadmin) return <Alert tone="warning">Only the superadmin can manage organizations.</Alert>;
  if (organizations.error) return <Alert tone="danger">{errorMessage(organizations.error)}</Alert>;

  const confirmDelete = async () => {
    setFailure("");
    try {
      await remove(deleting!.uuid).unwrap();
      if (organizations.data?.items.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      setFailure(errorMessage(error));
    }
    setDeleting(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Organizations"
        description="Each organization has its own users and roles."
        action={
          <Button variant="create" icon={<Plus size={15} />} onClick={() => setAdding(true)}>
            New organization
          </Button>
        }
      />
      {failure && <Alert tone="danger">{failure}</Alert>}

      <Table<Organization>
        loading={organizations.isLoading}
        rows={organizations.data?.items ?? []}
        rowKey={(organization) => organization.uuid}
        emptyTitle="No organizations yet"
        columns={[
          { header: "Name", cell: (o) => o.name },
          { header: "Contact", cell: (o) => [o.email, o.phone].filter(Boolean).join(" · ") || "–" },
          {
            header: "Status",
            cell: (o) => (
              <Badge tone={o.is_active ? "success" : "neutral"} dot>
                {o.is_active ? "Active" : "Inactive"}
              </Badge>
            ),
          },
          { header: "Created", cell: (o) => new Date(o.created_at).toLocaleDateString() },
          {
            header: "Actions",
            numeric: true,
            cell: (o) => (
              <span className="flex justify-end gap-1">
                <IconButton label={`Edit ${o.name}`} onClick={() => setEditing(o.uuid)}>
                  <Pencil size={15} />
                </IconButton>
                <IconButton label={`Delete ${o.name}`} tone="danger" onClick={() => setDeleting(o)}>
                  <Trash2 size={15} />
                </IconButton>
              </span>
            ),
          },
        ]}
      />
      {organizations.data && organizations.data.meta.totalPages > 1 && <Pagination meta={organizations.data.meta} onPageChange={setPage} />}

      {adding && <AddOrganization onClose={() => setAdding(false)} />}
      {editing && <EditOrganization uuid={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete organization"
        message={`Everyone in ${deleting?.name} will lose access.`}
        loading={removing}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function AddOrganization({ onClose }: { onClose: () => void }) {
  const [create] = useCreateOrganizationMutation();
  return (
    <FormModal
      title="New organization"
      submitLabel="Create organization"
      variant="create"
      onClose={onClose}
      onSubmit={(form) => {
        const owner = formValues(form, "owner_name", "owner_email", "owner_phone", "owner_password");
        return create({
          ...formValues(form, "name", "email", "phone", "address"),
          owner: { name: owner.owner_name, email: owner.owner_email, phone: owner.owner_phone, password: owner.owner_password },
        }).unwrap();
      }}
    >
      <OrganizationFields />
      <fieldset className="flex flex-col gap-4 border-t border-line pt-4">
        <legend className="pr-2 text-[13px] font-semibold text-heading">Owner account</legend>
        <Input label="Owner name" name="owner_name" maxLength={100} required />
        <Input label="Owner email" name="owner_email" type="email" hint="Give an email, a phone number, or both." />
        <Input label="Owner phone" name="owner_phone" type="tel" pattern="\+?\d{6,15}" title="6 to 15 digits, optionally starting with +" />
        <Input label="Owner password" name="owner_password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint="At least 8 characters." required />
      </fieldset>
    </FormModal>
  );
}

function EditOrganization({ uuid, onClose }: { uuid: string; onClose: () => void }) {
  const { data: organization, error } = useGetOrganizationQuery(uuid);
  const [update] = useUpdateOrganizationMutation();

  if (!organization) {
    return (
      <Modal open onClose={onClose} title="Edit organization">
        {error ? <Alert tone="danger">{errorMessage(error)}</Alert> : <Spinner />}
      </Modal>
    );
  }

  return (
    <FormModal
      title="Edit organization"
      submitLabel="Save"
      onClose={onClose}
      onSubmit={(form) => update({ uuid, ...organizationValues(form), is_active: form.has("is_active") }).unwrap()}
    >
      <OrganizationFields organization={organization} />
      <Switch label="Active (its users can sign in)" name="is_active" defaultChecked={organization.is_active} />
    </FormModal>
  );
}
