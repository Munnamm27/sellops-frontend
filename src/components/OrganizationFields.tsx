import type { Organization } from "../features/organizations/organizationsApi";
import { formValues } from "../lib/formValues";
import { Input, Textarea } from "./ui";

export function OrganizationFields({ organization }: { organization?: Organization }) {
  return (
    <>
      <Input label="Organization name" name="name" defaultValue={organization?.name} maxLength={100} required />
      <Input label="Contact email" name="email" type="email" defaultValue={organization?.email ?? ""} />
      <Input label="Contact phone" name="phone" type="tel" defaultValue={organization?.phone ?? ""} />
      <Textarea label="Address" name="address" defaultValue={organization?.address ?? ""} />
    </>
  );
}

/** For updates: phone and address may be emptied; an empty email is left unchanged. */
export function organizationValues(form: FormData) {
  return {
    ...formValues(form, "name", "email"),
    phone: String(form.get("phone")).trim(),
    address: String(form.get("address")).trim(),
  };
}
