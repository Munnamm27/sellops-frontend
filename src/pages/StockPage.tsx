import { Bell, History, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { AdjustStock, itemName, LowStockWarning, StockHistory } from "../components/StockDialogs";
import { Alert, Badge, Button, IconButton, Input, Pagination, Switch, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetStockQuery, type StockItem } from "../features/stock/stockApi";
import { errorMessage } from "../services/errorMessage";

type Open = { dialog: "adjust" | "warning" | "history"; item?: StockItem };

export function StockPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [params] = useSearchParams();
  const [lowOnly, setLowOnly] = useState(params.has("low")); // the home page links here with ?low
  const [open, setOpen] = useState<Open | null>(null);
  const stock = useGetStockQuery(
    { page, limit: 10, ...(search && { search }), ...(lowOnly && { low_only: true }) },
    { skip: !can("stock.view") },
  );
  const close = () => setOpen(null);

  if (!can("stock.view")) return <Alert tone="warning">You do not have permission to view stock.</Alert>;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Stock"
        description="What is on the shelf, and every change made to it."
        action={
          <Button variant="outline" icon={<History size={15} />} onClick={() => setOpen({ dialog: "history" })}>
            All history
          </Button>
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
        <Input label="Search" name="search" type="search" placeholder="Product name or SKU" maxLength={100} />
        <Button type="submit" variant="outline" icon={<Search size={14} />}>
          Search
        </Button>
        <div className="flex h-9 items-center">
          <Switch
            label="Low stock only"
            checked={lowOnly}
            onChange={(event) => {
              setLowOnly(event.target.checked);
              setPage(1);
            }}
          />
        </div>
      </form>

      {stock.error ? (
        <Alert tone="danger">{errorMessage(stock.error)}</Alert>
      ) : (
        <Table<StockItem>
          loading={stock.isLoading}
          rows={stock.data?.items ?? []}
          rowKey={(item) => item.uuid}
          emptyTitle={search || lowOnly ? "Nothing matches" : "No products yet"}
          columns={[
            {
              header: "Item",
              cell: (item) => (
                <span className="flex items-center gap-2.5">
                  {item.image_url && <img src={item.image_url} alt="" className="size-10 shrink-0 rounded-md border border-line bg-white object-contain" />}
                  <span>
                    {item.product_name}
                    <span className="block text-xs text-ink-secondary">{[item.name, item.sku].filter(Boolean).join(" · ")}</span>
                  </span>
                </span>
              ),
            },
            { header: "In stock", numeric: true, cell: (item) => item.stock_quantity },
            { header: "Reserved", numeric: true, cell: (item) => item.reserved_quantity },
            { header: "Available", numeric: true, cell: (item) => item.available },
            {
              header: "Status",
              cell: (item) => (
                <Badge tone={item.available === 0 ? "danger" : item.is_low ? "warning" : "success"} dot>
                  {item.available === 0 ? "Out of stock" : item.is_low ? "Low" : "In stock"}
                </Badge>
              ),
            },
            {
              header: "Actions",
              numeric: true,
              cell: (item) => (
                <span className="flex justify-end gap-1">
                  {can("stock.adjust") && (
                    <>
                      <IconButton label={`Adjust stock of ${itemName(item)}`} onClick={() => setOpen({ dialog: "adjust", item })}>
                        <SlidersHorizontal size={15} />
                      </IconButton>
                      <IconButton label={`Low-stock warning for ${itemName(item)}`} onClick={() => setOpen({ dialog: "warning", item })}>
                        <Bell size={15} />
                      </IconButton>
                    </>
                  )}
                  <IconButton label={`History of ${itemName(item)}`} onClick={() => setOpen({ dialog: "history", item })}>
                    <History size={15} />
                  </IconButton>
                </span>
              ),
            },
          ]}
        />
      )}
      {stock.data && stock.data.meta.totalPages > 1 && <Pagination meta={stock.data.meta} onPageChange={setPage} />}

      {open?.dialog === "adjust" && <AdjustStock item={open.item!} onClose={close} />}
      {open?.dialog === "warning" && <LowStockWarning item={open.item!} onClose={close} />}
      {open?.dialog === "history" && <StockHistory item={open.item} onClose={close} />}
    </div>
  );
}
