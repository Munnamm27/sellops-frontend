import { Ban, Banknote, CheckCircle2, ChevronRight, CreditCard, PackageX, Receipt, ShoppingCart, Truck } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useOutletContext } from "react-router";
import { statuses, taka } from "../components/OrderDialogs";
import { Alert, Card, StatCard } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { Scorecard } from "../features/conversations/Scorecard";
import { useGetOrderStatsQuery, useGetOrdersQuery, type OrderStatus } from "../features/orders/ordersApi";
import { useGetStockQuery } from "../features/stock/stockApi";
import { errorMessage } from "../services/errorMessage";

function ActionCard({ to, label, action, count, icon }: { to: string; label: string; action: string; count?: number; icon: ReactNode }) {
  const waiting = Boolean(count);
  return (
    <Link
      to={to}
      className="group flex flex-col rounded-xl border border-line bg-card p-4 shadow-card transition hover:border-line-strong hover:bg-hover/60"
    >
      <span className="flex items-center justify-between text-ink-secondary">
        <span className="text-xs font-medium">{label}</span>
        <span
          className={`flex size-8 items-center justify-center rounded-lg ${waiting ? "bg-accent-tint text-accent-ink" : "bg-hover text-ink-secondary"}`}
          aria-hidden
        >
          {icon}
        </span>
      </span>
      <span className="mt-3 text-2xl font-semibold tracking-tight text-heading tabular-nums">{count ?? "…"}</span>
      <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-secondary group-hover:text-ink">
        {waiting ? action : "All clear"} <ChevronRight size={14} aria-hidden />
      </span>
    </Link>
  );
}

function OrderStats({ period }: { period: { date_from: string; date_to: string } }) {
  const stats = useGetOrderStatsQuery(period);
  const data = stats.isFetching ? undefined : stats.data;
  const show = (n: number | undefined) => (n === undefined ? "…" : n.toLocaleString());
  const kept = data ? data.orders - data.by_status.cancelled : 0;
  const top = data ? Math.max(1, ...Object.values(data.by_status)) : 1;

  if (stats.error) return <Alert tone="danger">{errorMessage(stats.error)}</Alert>;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Orders" value={show(data?.orders)} icon={<Receipt size={16} />} hint="Placed in this period" />
        <StatCard label="Revenue" value={data ? taka(data.revenue) : "…"} icon={<Banknote size={16} />} hint="Order totals, cancelled left out" />
        <StatCard label="Average order" value={data ? (kept ? taka(Number(data.revenue) / kept) : "–") : "…"} icon={<ShoppingCart size={16} />} />
        <StatCard label="Delivered" value={show(data?.by_status.delivered)} icon={<CheckCircle2 size={16} />} />
        <StatCard label="Cancelled" value={show(data?.by_status.cancelled)} icon={<Ban size={16} />} />
      </div>
      <Card title="Where this period's orders are now">
        <ul className="flex flex-col gap-2.5">
          {(Object.keys(statuses) as OrderStatus[]).map((status) => {
            const count = data?.by_status[status] ?? 0;
            return (
              <li key={status} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-[13px]">
                <span className="text-ink-secondary">{statuses[status].label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-hover">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(count / top) * 100}%` }} />
                </span>
                <span className="text-right font-semibold text-heading tabular-nums">{show(data?.by_status[status])}</span>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}

export function HomePage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const orders = !can("order.view");
  // limit 1: only the totals are needed
  const count = (data?: { meta: { totalItems: number } }) => data?.meta.totalItems;
  const toConfirm = count(useGetOrdersQuery({ page: 1, limit: 1, status: "placed" }, { skip: orders }).data);
  const toApprove = count(useGetOrdersQuery({ page: 1, limit: 1, payment: "needs_approval" }, { skip: orders }).data);
  const toSend = count(useGetOrdersQuery({ page: 1, limit: 1, status: "confirmed" }, { skip: orders }).data);
  const lowStock = count(useGetStockQuery({ page: 1, limit: 1, low_only: true }, { skip: !can("stock.view") }).data);
  const chats = can("conversation.view");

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
          .
        </Alert>
      )}

      {(!orders || can("stock.view")) && (
        <section aria-label="Needs your action" className="space-y-3">
          <h2 className="text-sm font-semibold text-heading">Needs your action</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {!orders && (
              <>
                <ActionCard to="/orders?status=placed" label="Orders to confirm" action="Review" count={toConfirm} icon={<ShoppingCart size={16} />} />
                <ActionCard to="/orders/payments" label="Payments to approve" action="Review" count={toApprove} icon={<CreditCard size={16} />} />
                <ActionCard to="/orders?status=confirmed" label="Ready to send for delivery" action="Send" count={toSend} icon={<Truck size={16} />} />
              </>
            )}
            {can("stock.view") && <ActionCard to="/inventory/stock?low" label="Low stock" action="Restock" count={lowStock} icon={<PackageX size={16} />} />}
          </div>
        </section>
      )}

      {(!orders || chats) && (
        <section aria-label="Stats" className="space-y-3">
          <h2 className="text-sm font-semibold text-heading">Stats</h2>
          <Scorecard chats={chats}>{(period) => !orders && <OrderStats period={period} />}</Scorecard>
        </section>
      )}
    </div>
  );
}
