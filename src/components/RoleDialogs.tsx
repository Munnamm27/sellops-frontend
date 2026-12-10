import { useCreateRoleMutation, useGetRoleQuery, useUpdateRoleMutation } from "../features/roles/rolesApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { Alert, Input, Modal, Spinner, Textarea } from "./ui";

export function AddRole({ onClose }: { onClose: () => void }) {
  const [create] = useCreateRoleMutation();
  return (
    <FormModal
      title="New role"
      submitLabel="Create role"
      variant="create"
      onClose={onClose}
      onSubmit={(form) => create(formValues(form, "name", "description") as { name: string }).unwrap()}
    >
      <Input label="Role name" name="name" maxLength={100} hint="After creating it, tick its permissions in the table." required />
      <Textarea label="Description" name="description" />
    </FormModal>
  );
}

export function EditRole({ uuid, onClose }: { uuid: string; onClose: () => void }) {
  const { data: role, error } = useGetRoleQuery(uuid);
  const [update] = useUpdateRoleMutation();

  if (!role) {
    return (
      <Modal open onClose={onClose} title="Edit role">
        {error ? <Alert tone="danger">{errorMessage(error)}</Alert> : <Spinner />}
      </Modal>
    );
  }

  return (
    <FormModal
      title="Edit role"
      submitLabel="Save"
      onClose={onClose}
      onSubmit={(form) => update({ uuid, name: String(form.get("name")).trim(), description: String(form.get("description")).trim() }).unwrap()}
    >
      <Input label="Role name" name="name" defaultValue={role.name} maxLength={100} required />
      <Textarea label="Description" name="description" defaultValue={role.description ?? ""} />
    </FormModal>
  );
}
