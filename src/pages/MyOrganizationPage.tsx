import { useState, type FormEvent } from "react";
import { useOutletContext } from "react-router";
import { OrganizationFields, organizationValues } from "../components/OrganizationFields";
import { PageHeader } from "../components/PageHeader";
import { Alert, Button, Card, Spinner } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetMyOrganizationQuery, useUpdateMyOrganizationMutation } from "../features/organizations/organizationsApi";
import { errorMessage } from "../services/errorMessage";

export function MyOrganizationPage() {
  const me = useOutletContext<Me>();
  const allowed = me.permissions.includes("organization.view");
  const canUpdate = me.permissions.includes("organization.update");
  const { data: organization, error } = useGetMyOrganizationQuery(undefined, { skip: !allowed });
  const [update, result] = useUpdateMyOrganizationMutation();
  const [dirty, setDirty] = useState(false);

  if (!allowed) return <Alert tone="warning">You do not have permission to view the organization.</Alert>;
  if (error) return <Alert tone="danger">{errorMessage(error)}</Alert>;
  if (!organization) return <Spinner size="lg" />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await update(organizationValues(new FormData(event.currentTarget)));
    if (!saved.error) setDirty(false);
  };

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeader title="Organization" description="Your organization's name and contact details." />
      <Card>
        <form onSubmit={submit} onChange={() => setDirty(true)} className="flex flex-col gap-4">
          {result.error && <Alert tone="danger">{errorMessage(result.error)}</Alert>}
          {result.isSuccess && !dirty && <Alert tone="success">Saved.</Alert>}
          <fieldset disabled={!canUpdate} className="flex flex-col gap-4">
            <OrganizationFields organization={organization} />
          </fieldset>
          {canUpdate && (
            <Button type="submit" className="self-start" loading={result.isLoading} disabled={!dirty}>
              Save changes
            </Button>
          )}
        </form>
      </Card>
    </div>
  );
}
