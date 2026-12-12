import { ChevronRight, Plus, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useOutletContext, useSearchParams } from "react-router";
import { dayDate, orderNumber, owed, paymentStatuses, shortDate, statuses, taka } from "../components/OrderDialogs";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, Input, Pagination, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetOrdersQuery, type Order, type OrderStatus } from "../features/orders/ordersApi";
import { cn } from "../lib/cn";
import { errorMessage } from "../services/errorMessage";

const tabs: Array<{ value: OrderStatus | ""; label: string }> = [
  { value: "", label: "All" },
  ...Object.entries(statuses).map(([value, s]) => ({
    value: value as OrderStatus,
    label: s.label,
  })),
];

export function OrdersPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // the home page links here with ?status=
  const [params] = useSearchParams();
  const linked = params.get("status") ?? "";
  const [status, setStatus] = useState<OrderStatus | "">(linked in statuses ? (linked as OrderStatus) : "");
  const navigate = useNavigate();
  const orders = useGetOrdersQuery({ page, limit: 10, ...(search && { search }), ...(status && { status }) }, { skip: !can("order.view") });

  if (!can("order.view")) return <Alert tone="warning">You do not have permission to view orders.</Alert>;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Orders"
        description="Take orders and follow them to the customer's door."
        action={
          // picking items needs the product list
          can("order.create") &&
          can("product.view") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => navigate("/orders/new")}>
              New order
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 border-b border-line md:flex-row md:items-end md:justify-between">
        <nav aria-label="Filter by status" className="-mb-px flex gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={status === tab.value}
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={cn(
                "whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[13px] font-medium transition",
                status === tab.value ? "border-accent text-heading" : "border-transparent text-ink-secondary hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <form
          role="search"
          className="pb-2.5 md:w-72"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(String(new FormData(event.currentTarget).get("search")).trim());
            setPage(1);
          }}
        >
          <Input
            aria-label="Search orders"
            name="search"
            type="search"
            placeholder="Search name, phone or order number"
            icon={<Search size={14} />}
            maxLength={100}
          />
        </form>
      </div>

      {orders.error ? (
        <Alert tone="danger">{errorMessage(orders.error)}</Alert>
      ) : (
        <Table<Order>
          loading={orders.isLoading}
          rows={orders.data?.items ?? []}
          rowKey={(order) => order.uuid}
          emptyTitle={search || status ? "Nothing matches" : "No orders yet"}
          columns={[
            {
              header: "Order",
              cell: (order) => (
                <span>
                  <Link
                    to={`/orders/${order.uuid}`}
                    aria-label={`Open order ${orderNumber(order)}`}
                    className="font-mono text-[12px] font-medium text-heading hover:text-brand-dark hover:underline"
                  >
                    {orderNumber(order)}
                  </Link>
                  {order.by_ai && (
                    <span className="ml-2 align-middle">
                      <Badge tone="ai">
                        <Sparkles size={12} aria-hidden /> AI
                      </Badge>
                    </span>
                  )}
                  <span className="block text-xs text-ink-secondary">{shortDate(order.created_at)}</span>
                </span>
              ),
            },
            {
              header: "Customer",
              cell: (order) => (
                <span>
                  <span className="font-medium text-ink">{order.customer_name}</span>
                  <span className="block text-xs text-ink-secondary">{order.customer_phone}</span>
                </span>
              ),
            },
            {
              header: "Deliver to",
              cell: (order) => (
                <span>
                  {order.district}
                  <span className="block text-xs text-ink-secondary">{order.thana}</span>
                  <span className="block text-xs text-ink-secondary">Est. {dayDate(order.estimated_delivery_date)}</span>
                </span>
              ),
            },
            {
              header: "Total",
              numeric: true,
              cell: (order) => {
                const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <span>
                    <span className="font-medium text-ink">{taka(order.total)}</span>
                    <span className="block text-xs text-ink-secondary">
                      {count} {count === 1 ? "item" : "items"}
                    </span>
                  </span>
                );
              },
            },
            {
              header: "Payment",
              cell: (order) => (
                <span className="flex flex-col items-start gap-1">
                  {owed(order).uncollected > 0 ? (
                    // delivered but money not collected: the thing to chase
                    <Badge tone="warning" dot>
                      {taka(owed(order).uncollected)} due
                    </Badge>
                  ) : (
                    <Badge tone={paymentStatuses[order.payment_status].tone}>{paymentStatuses[order.payment_status].label}</Badge>
                  )}
                  {Number(order.pending) > 0 && <span className="text-xs text-accent-ink">Needs approval</span>}
                </span>
              ),
            },
            {
              header: "Status",
              cell: (order) => (
                <Badge tone={statuses[order.status].tone} dot>
                  {statuses[order.status].label}
                </Badge>
              ),
            },
            {
              header: "",
              numeric: true,
              cell: (order) => (
                <Link to={`/orders/${order.uuid}`} tabIndex={-1} aria-hidden className="inline-flex text-muted hover:text-ink">
                  <ChevronRight size={16} />
                </Link>
              ),
            },
          ]}
        />
      )}
      {orders.data && orders.data.meta.totalPages > 1 && <Pagination meta={orders.data.meta} onPageChange={setPage} />}
    </div>
  );
}
