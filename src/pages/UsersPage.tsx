import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { FormModal } from "../components/FormModal";
import { PageHeader } from "../components/PageHeader";
import { Alert, Avatar, Badge, Button, ConfirmDialog, IconButton, Input, Pagination, Select, Spinner, Switch, Table, Modal } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetRolesQuery, type Role } from "../features/roles/rolesApi";
import { useCreateUserMutation, useDeleteUserMutation, useGetUserQuery, useGetUsersQuery, useUpdateUserMutation, type User } from "../features/users/usersApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";

export function UsersPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const [page, setPage] = useState(1);
  const users = useGetUsersQuery({ page, limit: 10 }, { skip: !can("user.view") });
  const roles = useGetRolesQuery(undefined, { skip: !can("role.view") });
  const [remove, { isLoading: removing }] = useDeleteUserMutation();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [failure, setFailure] = useState("");

  if (!can("user.view")) return <Alert tone="warning">You do not have permission to view users.</Alert>;
  if (users.error) return <Alert tone="danger">{errorMessage(users.error)}</Alert>;

  // only roles no stronger than my own can be handed out
  const assignable = (roles.data ?? []).filter((role) => role.permissions.every(can));

  const confirmDelete = async () => {
    setFailure("");
    try {
      await remove(deleting!.uuid).unwrap();
      // do not stay on a page that just became empty
      if (users.data?.items.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      setFailure(errorMessage(error));
    }
    setDeleting(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Users"
        description="Add people to your organization and give each one a role."
        action={
          can("user.create") &&
          can("role.view") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setAdding(true)}>
              Add user
            </Button>
          )
        }
      />
      {failure && <Alert tone="danger">{failure}</Alert>}

      <Table<User>
        loading={users.isLoading}
        rows={users.data?.items ?? []}
        rowKey={(user) => user.uuid}
        columns={[
          {
            header: "Name",
            cell: (user) => (
              <span className="flex items-center gap-2.5">
                <Avatar name={user.name} size="sm" />
                {user.name}
                {user.uuid === me.uuid && <Badge>You</Badge>}
              </span>
            ),
          },
          { header: "Email / phone", cell: (user) => [user.email, user.phone].filter(Boolean).join(" · ") },
          { header: "Role", cell: (user) => <Badge tone="info">{user.role?.name ?? "None"}</Badge> },
          {
            header: "Status",
            cell: (user) => (
              <Badge tone={user.is_active ? "success" : "neutral"} dot>
                {user.is_active ? "Active" : "Inactive"}
              </Badge>
            ),
          },
          { header: "Last sign-in", cell: (user) => (user.last_login_at ? new Date(user.last_login_at).toLocaleDateString() : "Never") },
          {
            header: "Actions",
            numeric: true,
            cell: (user) => (
              <span className="flex justify-end gap-1">
                {can("user.update") && (
                  <IconButton label={`Edit ${user.name}`} onClick={() => setEditing(user.uuid)}>
                    <Pencil size={15} />
                  </IconButton>
                )}
                {can("user.delete") && user.uuid !== me.uuid && (
                  <IconButton label={`Delete ${user.name}`} tone="danger" onClick={() => setDeleting(user)}>
                    <Trash2 size={15} />
                  </IconButton>
                )}
              </span>
            ),
          },
        ]}
      />
      {users.data && users.data.meta.totalPages > 1 && <Pagination meta={users.data.meta} onPageChange={setPage} />}

      {adding && <AddUser roles={assignable} onClose={() => setAdding(false)} />}
      {editing && <EditUser uuid={editing} isMe={editing === me.uuid} roles={assignable} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete user"
        message={`${deleting?.name} will no longer be able to sign in.`}
        loading={removing}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

const roleOptions = (roles: Role[]) => roles.map((role) => ({ value: role.uuid, label: role.name }));

function AddUser({ roles, onClose }: { roles: Role[]; onClose: () => void }) {
  const [create] = useCreateUserMutation();
  return (
    <FormModal
      title="Add user"
      submitLabel="Add user"
      variant="create"
      onClose={onClose}
      onSubmit={(form) => create(formValues(form, "name", "email", "phone", "password", "role_uuid")).unwrap()}
    >
      <Input label="Name" name="name" maxLength={100} required />
      <Input label="Email" name="email" type="email" hint="Give an email, a phone number, or both." />
      <Input label="Phone" name="phone" type="tel" pattern="\+?\d{6,15}" title="6 to 15 digits, optionally starting with +" />
      <Input label="Password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint="At least 8 characters." required />
      <Select label="Role" name="role_uuid" options={roleOptions(roles)} placeholder="Choose a role" required />
    </FormModal>
  );
}

function EditUser({ uuid, isMe, roles, onClose }: { uuid: string; isMe: boolean; roles: Role[]; onClose: () => void }) {
  const { data: user, error } = useGetUserQuery(uuid);
  const [update] = useUpdateUserMutation();

  if (!user) {
    return (
      <Modal open onClose={onClose} title="Edit user">
        {error ? <Alert tone="danger">{errorMessage(error)}</Alert> : <Spinner />}
      </Modal>
    );
  }

  return (
    <FormModal
      title="Edit user"
      submitLabel="Save"
      onClose={onClose}
      onSubmit={(form) =>
        update({
          uuid,
          ...formValues(form, "name", "email", "phone", "password", "role_uuid"),
          ...(!isMe && { is_active: form.has("is_active") }),
        }).unwrap()
      }
    >
      <Input label="Name" name="name" defaultValue={user.name} maxLength={100} required />
      <Input label="Email" name="email" type="email" defaultValue={user.email ?? ""} />
      <Input label="Phone" name="phone" type="tel" defaultValue={user.phone ?? ""} pattern="\+?\d{6,15}" title="6 to 15 digits, optionally starting with +" />
      {/* a role I cannot hand out is not in the list, so leave the role alone */}
      {roles.some((role) => role.uuid === user.role?.uuid) && (
        <Select label="Role" name="role_uuid" options={roleOptions(roles)} defaultValue={user.role!.uuid} />
      )}
      {/* changing your own password here would sign you out; Settings > Password handles that */}
      {!isMe && (
        <>
          <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint="Leave empty to keep the current one." />
          <Switch label="Active (can sign in)" name="is_active" defaultChecked={user.is_active} />
        </>
      )}
    </FormModal>
  );
}
