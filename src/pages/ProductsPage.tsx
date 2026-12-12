import { Layers, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeader } from "../components/PageHeader";
import { AddProduct, EditProduct, ProductVariants } from "../components/ProductDialogs";
import { Alert, Badge, Button, ConfirmDialog, IconButton, Input, Pagination, Select, Table } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import { useGetCategoriesQuery } from "../features/categories/categoriesApi";
import { useDeleteProductMutation, useGetProductsQuery, type Product } from "../features/products/productsApi";
import { errorMessage } from "../services/errorMessage";

export function ProductsPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const products = useGetProductsQuery(
    { page, limit: 10, ...(search && { search }), ...(category && { category_uuid: category }) },
    { skip: !can("product.view") },
  );
  const categories = useGetCategoriesQuery(undefined, { skip: !can("category.view") });
  const [remove, { isLoading: removing }] = useDeleteProductMutation();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [showing, setShowing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [failure, setFailure] = useState("");

  if (!can("product.view")) return <Alert tone="warning">You do not have permission to view products.</Alert>;

  const confirmDelete = async () => {
    setFailure("");
    try {
      await remove(deleting!.uuid).unwrap();
      // do not stay on a page that just became empty
      if (products.data?.items.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      setFailure(errorMessage(error));
    }
    setDeleting(null);
  };

  const price = ({ variants }: Product) => {
    const prices = variants.map((v) => Number(v.discounted_price));
    const [low, high] = [Math.min(...prices), Math.max(...prices)];
    const discount = Math.max(...variants.map((v) => Number(v.discount_percent)));
    return (
      <span className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
        {discount > 0 && <Badge tone="success">up to {discount}% off</Badge>}
        {low === high ? low.toFixed(2) : `${low.toFixed(2)} – ${high.toFixed(2)}`}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Products"
        description="What you sell, with prices, discounts and stock."
        action={
          can("product.create") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setAdding(true)}>
              Add product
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
        <Input label="Search" name="search" type="search" placeholder="Product name" maxLength={100} />
        {categories.data && (
          <Select
            label="Category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            options={categories.data.map((c) => ({ value: c.uuid, label: c.name }))}
            placeholder="All categories"
          />
        )}
        <Button type="submit" variant="outline" icon={<Search size={14} />}>
          Search
        </Button>
      </form>

      {failure && <Alert tone="danger">{failure}</Alert>}
      {products.error ? (
        <Alert tone="danger">{errorMessage(products.error)}</Alert>
      ) : (
        <Table<Product>
          loading={products.isLoading}
          rows={products.data?.items ?? []}
          rowKey={(product) => product.uuid}
          emptyTitle={search || category ? "No products match" : "No products yet"}
          columns={[
            {
              header: "Product",
              cell: (product) => (
                <span className="flex items-center gap-2.5">
                  {product.image_url && <img src={product.image_url} alt="" className="size-10 shrink-0 rounded-md border border-line bg-white object-contain" />}
                  {product.name}
                </span>
              ),
            },
            { header: "Category", cell: (p) => [p.category?.name, p.subcategory?.name].filter(Boolean).join(" › ") || "—" },
            { header: "Variants", numeric: true, cell: (p) => p.variants.length },
            { header: "Price", numeric: true, cell: price },
            { header: "Stock", numeric: true, cell: (p) => p.variants.reduce((sum, v) => sum + v.stock_quantity, 0) },
            {
              header: "Status",
              cell: (p) => (
                <Badge tone={p.is_active ? "success" : "neutral"} dot>
                  {p.is_active ? "Active" : "Inactive"}
                </Badge>
              ),
            },
            {
              header: "Actions",
              numeric: true,
              cell: (product) => (
                <span className="flex justify-end gap-1">
                  <IconButton label={`Variants of ${product.name}`} onClick={() => setShowing(product.uuid)}>
                    <Layers size={15} />
                  </IconButton>
                  {can("product.update") && (
                    <IconButton label={`Edit ${product.name}`} onClick={() => setEditing(product.uuid)}>
                      <Pencil size={15} />
                    </IconButton>
                  )}
                  {can("product.delete") && (
                    <IconButton label={`Delete ${product.name}`} tone="danger" onClick={() => setDeleting(product)}>
                      <Trash2 size={15} />
                    </IconButton>
                  )}
                </span>
              ),
            },
          ]}
        />
      )}
      {products.data && products.data.meta.totalPages > 1 && <Pagination meta={products.data.meta} onPageChange={setPage} />}

      {adding && <AddProduct canViewCategories={can("category.view")} onClose={() => setAdding(false)} />}
      {editing && <EditProduct uuid={editing} canViewCategories={can("category.view")} onClose={() => setEditing(null)} />}
      {showing && <ProductVariants uuid={showing} canEdit={can("product.update")} onClose={() => setShowing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete product"
        message={`${deleting?.name} and its variants will be removed.`}
        loading={removing}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
