import { Eye, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link, useOutletContext } from "react-router";
import { NewOrder, orderNumber, paymentStatuses, statuses, taka } from "../components/OrderDialogs";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, Button, Input, Pagination, Select, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetOrdersQuery, type Order, type OrderStatus } from "../features/orders/ordersApi";
import { errorMessage } from "../services/errorMessage";

export function OrdersPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [creating, setCreating] = useState(false);
  const orders = useGetOrdersQuery(
    { page, limit: 10, ...(search && { search }), ...(status && { status }) },
    { skip: !can("order.view") },
  );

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
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setCreating(true)}>
              New order
            </Button>
          )
        }
      />

      <form
        role="search"
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(String(new FormData(event.currentTarget).get("search")).trim());
          setPage(1);
        }}
      >
        <Input label="Search" name="search" type="search" placeholder="Name, phone or order number" maxLength={100} />
        <Button type="submit" variant="outline" icon={<Search size={14} />}>
          Search
        </Button>
        <Select
          label="Status"
          value={status}
          placeholder="All"
          onChange={(event) => {
            setStatus(event.target.value as OrderStatus | "");
            setPage(1);
          }}
          options={Object.entries(statuses).map(([value, s]) => ({ value, label: s.label }))}
        />
      </form>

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
                  <Link to={`/orders/${order.uuid}`} className="font-medium text-brand-dark hover:underline">
                    {orderNumber(order)}
                  </Link>
                  <span className="block text-xs text-ink-secondary">{new Date(order.created_at).toLocaleDateString()}</span>
                </span>
              ),
            },
            {
              header: "Customer",
              cell: (order) => (
                <span>
                  {order.customer_name}
                  <span className="block text-xs text-ink-secondary">{order.customer_phone}</span>
                </span>
              ),
            },
            { header: "Deliver to", cell: (order) => `${order.thana}, ${order.district}` },
            { header: "Items", numeric: true, cell: (order) => order.items.reduce((sum, item) => sum + item.quantity, 0) },
            { header: "Total", numeric: true, cell: (order) => taka(order.total) },
            {
              header: "Payment",
              cell: (order) => (
                <span>
                  <Badge tone={paymentStatuses[order.payment_status].tone}>{paymentStatuses[order.payment_status].label}</Badge>
                  {Number(order.pending) > 0 && <span className="mt-0.5 block text-xs text-ink-secondary">Needs approval</span>}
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
              header: "Actions",
              numeric: true,
              cell: (order) => (
                <Link
                  to={`/orders/${order.uuid}`}
                  aria-label={`Open order ${orderNumber(order)}`}
                  title={`Open order ${orderNumber(order)}`}
                  className="inline-flex size-8 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-brand-tint hover:text-brand-dark"
                >
                  <Eye size={15} />
                </Link>
              ),
            },
          ]}
        />
      )}
      {orders.data && orders.data.meta.totalPages > 1 && <Pagination meta={orders.data.meta} onPageChange={setPage} />}

      {creating && <NewOrder onClose={() => setCreating(false)} />}
    </div>
  );
}
