import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Fragment, useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { AddRole, EditRole } from "../components/RoleDialogs";
import { Alert, Button, Card, ConfirmDialog, IconButton, Spinner } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useDeleteRoleMutation, useGetPermissionsQuery, useGetRolesQuery, useSetRolePermissionsMutation, type Role } from "../features/roles/rolesApi";
import { errorMessage } from "../services/errorMessage";

export function RolesMatrixPage() {
  const me = useOutletContext<Me>();
  const allowed = me.permissions.includes("role.view");
  const roles = useGetRolesQuery(undefined, { skip: !allowed });
  const permissions = useGetPermissionsQuery(undefined, { skip: !allowed });
  const [save, { isLoading: saving }] = useSetRolePermissionsMutation();
  /** unsaved permission lists, only for roles that differ from the server */
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [failure, setFailure] = useState("");
  const [remove, { isLoading: removing }] = useDeleteRoleMutation();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  if (!allowed) return <Alert tone="warning">You do not have permission to view roles.</Alert>;
  const loadError = roles.error ?? permissions.error;
  if (loadError) return <Alert tone="danger">{errorMessage(loadError)}</Alert>;
  const roleList = roles.data;
  const permissionList = permissions.data;
  if (!roleList || !permissionList) return <Spinner size="lg" />;

  const mine = new Set(me.permissions);
  // same rules as the backend: Owner is fixed, and nobody edits a role stronger than their own
  const editable = (role: Role) => mine.has("role.update") && !role.is_system && role.permissions.every((code) => mine.has(code));
  const current = (role: Role) => draft[role.uuid] ?? role.permissions;
  const changed = Object.keys(draft).length;
  const modules = [...new Set(permissionList.map((p) => p.module))];

  const toggle = (role: Role, code: string) => {
    const list = current(role);
    const next = list.includes(code) ? list.filter((c) => c !== code) : [...list, code];
    const unchanged = next.length === role.permissions.length && next.every((c) => role.permissions.includes(c));
    const { [role.uuid]: _, ...rest } = draft;
    setDraft(unchanged ? rest : { ...rest, [role.uuid]: next });
  };

  const saveAll = async () => {
    setFailure("");
    // one at a time, so a failure keeps the unsaved roles on screen
    for (const [uuid, list] of Object.entries(draft)) {
      try {
        await save({ uuid, permissions: list }).unwrap();
        setDraft(({ [uuid]: _, ...rest }) => rest);
      } catch (error) {
        setFailure(`${roleList.find((r) => r.uuid === uuid)?.name}: ${errorMessage(error)}`);
        return;
      }
    }
  };

  const confirmDelete = async () => {
    const { uuid } = deleting!;
    setFailure("");
    try {
      await remove(uuid).unwrap();
      setDraft(({ [uuid]: _, ...rest }) => rest);
    } catch (error) {
      setFailure(errorMessage(error));
    }
    setDeleting(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Roles & permissions"
        description="Create roles, then tick what each one is allowed to do. Assign roles on the Users page."
        action={
          mine.has("role.create") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setAdding(true)}>
              New role
            </Button>
          )
        }
      />

      {failure && <Alert tone="danger">{failure}</Alert>}

      <Card
        title="Permission matrix"
        description={changed ? `Unsaved changes in ${changed} ${changed === 1 ? "role" : "roles"}` : "All changes saved"}
        actions={
          mine.has("role.update") && (
            <>
              <Button variant="outline" disabled={!changed || saving} onClick={() => setDraft({})}>
                Discard
              </Button>
              <Button disabled={!changed} loading={saving} onClick={saveAll}>
                Save changes
              </Button>
            </>
          )
        }
      >
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr className="bg-surface">
                <th scope="col" className="sticky left-0 z-1 border-b border-line bg-surface px-4 py-3 text-left text-xs font-medium text-ink-secondary">
                  Permission
                </th>
                {roleList.map((role) => (
                  <th key={role.uuid} scope="col" className="min-w-28 border-b border-line px-3 py-3 text-xs font-semibold text-heading">
                    <span className="inline-flex items-center gap-1.5">
                      {role.name}
                      {!editable(role) && <Lock size={12} className="text-muted" aria-label="Read only" />}
                    </span>
                    <span className="mt-1 flex h-8 justify-center gap-0.5">
                      {editable(role) && (
                        <IconButton label={`Rename ${role.name}`} onClick={() => setEditing(role.uuid)}>
                          <Pencil size={13} />
                        </IconButton>
                      )}
                      {mine.has("role.delete") && !role.is_system && role.permissions.every((code) => mine.has(code)) && (
                        <IconButton label={`Delete ${role.name}`} tone="danger" onClick={() => setDeleting(role)}>
                          <Trash2 size={13} />
                        </IconButton>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modules.map((module) => (
                <Fragment key={module}>
                  <tr>
                    <th
                      scope="colgroup"
                      colSpan={roleList.length + 1}
                      className="border-b border-line bg-brand-tint px-4 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-brand-dark"
                    >
                      {module}
                    </th>
                  </tr>
                  {permissionList
                    .filter((permission) => permission.module === module)
                    .map((permission) => (
                      <tr key={permission.code}>
                        <th scope="row" className="sticky left-0 z-1 border-b border-line bg-card px-4 py-2.5 text-left font-normal">
                          <span className="block text-ink">{permission.description}</span>
                          <span className="block text-xs text-ink-secondary">{permission.code}</span>
                        </th>
                        {roleList.map((role) => {
                          const checked = current(role).includes(permission.code);
                          const dirty = checked !== role.permissions.includes(permission.code);
                          return (
                            <td key={role.uuid} className={`border-b border-line text-center ${dirty ? "bg-accent-tint" : ""}`}>
                              <label className="flex justify-center px-3 py-3">
                                <input
                                  type="checkbox"
                                  className="size-4 accent-brand disabled:opacity-50"
                                  aria-label={`${role.name}: ${permission.description}`}
                                  checked={checked}
                                  // you can only hand out permissions you have yourself
                                  disabled={saving || !editable(role) || !mine.has(permission.code)}
                                  onChange={() => toggle(role, permission.code)}
                                />
                              </label>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {adding && <AddRole onClose={() => setAdding(false)} />}
      {editing && <EditRole uuid={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete role"
        message={`Delete the ${deleting?.name} role? A role that still has users cannot be deleted.`}
        loading={removing}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
