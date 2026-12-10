import { ChevronRight, KeyRound, ShieldCheck, Users } from "lucide-react";
import { Link, useOutletContext } from "react-router";
import { Alert, Card, StatCard } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetRolesQuery } from "../features/roles/rolesApi";
import { useGetUsersQuery } from "../features/users/usersApi";
import { visibleSections } from "../layout/nav";

export function HomePage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const users = useGetUsersQuery({ page: 1, limit: 1 }, { skip: !can("user.view") });
  const roles = useGetRolesQuery(undefined, { skip: !can("role.view") });
  const shortcuts = visibleSections(me).filter((section) => section.label !== "Dashboard");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-heading">Welcome, {me.name.split(" ")[0]}</h1>
        <p className="mt-1 text-[13px] text-ink-secondary">
          {me.organization ? `You are signed in to ${me.organization.name}.` : "You are signed in as the platform superadmin."}
        </p>
      </div>

      {me.is_superadmin && (
        <Alert title="No organization on this account">
          Create organizations and their owners under{" "}
          <Link to="/platform/organizations" className="font-semibold underline">
            Platform → Organizations
          </Link>
          . To manage users and roles, sign in as an organization owner.
        </Alert>
      )}

      {!me.is_superadmin && (
        <div className="grid gap-4 sm:grid-cols-3">
          {can("user.view") && <StatCard label="Team members" value={users.data?.meta.totalItems ?? "–"} icon={<Users size={16} />} />}
          {can("role.view") && <StatCard label="Roles" value={roles.data?.length ?? "–"} icon={<ShieldCheck size={16} />} />}
          <StatCard label="Your permissions" value={me.permissions.length} icon={<KeyRound size={16} />} hint={me.role?.name} />
        </div>
      )}

      <Card title="Go to">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map(({ label, icon: Icon, items }) => (
            <li key={label}>
              <Link
                to={items[0].to}
                className="flex items-center gap-3 rounded-lg border border-line p-3 transition hover:border-line-strong hover:bg-hover/60"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-card text-ink-secondary shadow-card" aria-hidden>
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">{label}</span>
                  <span className="block truncate text-xs text-ink-secondary">{items.map((item) => item.label).join(", ")}</span>
                </span>
                <ChevronRight size={16} className="text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
