import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useGetCategoriesQuery, type Category } from "../features/categories/categoriesApi";
import {
  useCreateProductMutation,
  useCreateVariantMutation,
  useDeleteVariantMutation,
  useGetProductQuery,
  useRemoveProductImageMutation,
  useUploadProductImageMutation,
  useUpdateProductMutation,
  useUpdateVariantMutation,
  type Product,
  type ProductInput,
  type Variant,
  type VariantInput,
} from "../features/products/productsApi";
import { errorMessage } from "../services/errorMessage";
import { FormModal } from "./FormModal";
import { Alert, Button, ConfirmDialog, IconButton, Input, Modal, Select, Spinner, Switch, Textarea } from "./ui";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** `prefix` keeps the field names apart when one form holds several variants. */
function VariantFields({ prefix = "", variant }: { prefix?: string; variant?: Variant }) {
  const money = { type: "number", min: 0, max: 9999999999, step: "0.01" } as const;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Input label="Variant name" name={`${prefix}name`} defaultValue={variant?.name ?? (prefix === "0." ? "Default" : "")} maxLength={100} required />
      <Input label="SKU" name={`${prefix}sku`} defaultValue={variant?.sku ?? ""} maxLength={64} />
      <Input label="Price" name={`${prefix}price`} {...money} defaultValue={variant?.price} required />
      <Input label="Discount %" name={`${prefix}discount_percent`} {...money} max={100} defaultValue={variant?.discount_percent ?? "0"} />
      <Input label="Cost price" name={`${prefix}cost_price`} {...money} defaultValue={variant?.cost_price ?? ""} />
      {/* afterwards stock changes on the Stock page, which keeps a history */}
      {!variant && <Input label="Opening stock" name={`${prefix}stock_quantity`} type="number" min={0} max={1000000000} step={1} defaultValue={0} required />}
    </div>
  );
}

function variantValues(form: FormData, prefix = ""): VariantInput {
  return {
    name: text(form, `${prefix}name`),
    sku: text(form, `${prefix}sku`) || null,
    price: text(form, `${prefix}price`),
    discount_percent: text(form, `${prefix}discount_percent`) || "0",
    cost_price: text(form, `${prefix}cost_price`) || null,
    ...(form.has(`${prefix}stock_quantity`) && { stock_quantity: Number(text(form, `${prefix}stock_quantity`)) }),
  };
}

function ProductFields({ product, categories }: { product?: Product; categories?: Category[] }) {
  const [categoryUuid, setCategoryUuid] = useState(product?.category?.uuid ?? "");
  const subcategories = categories?.find((c) => c.uuid === categoryUuid)?.subcategories ?? [];
  const options = (items: { uuid: string; name: string }[]) => items.map((i) => ({ value: i.uuid, label: i.name }));

  return (
    <>
      <Input label="Product name" name="product_name" defaultValue={product?.name} maxLength={100} required />
      <Textarea label="Description" name="description" defaultValue={product?.description ?? ""} maxLength={2000} />
      {categories && (
        <div className="grid grid-cols-2 gap-3">
          <Select label="Category" name="category_uuid" value={categoryUuid} onChange={(e) => setCategoryUuid(e.target.value)} options={options(categories)} placeholder="None" />
          {/* the key resets the choice when the category changes */}
          <Select key={categoryUuid} label="Subcategory" name="subcategory_uuid" defaultValue={product?.subcategory?.uuid ?? ""} options={options(subcategories)} placeholder="None" disabled={subcategories.length === 0} />
        </div>
      )}
      {product?.image_url && (
        <div className="flex items-center gap-3">
          <img src={product.image_url} alt={product.name} className="size-16 rounded-md border border-line bg-white object-contain" />
          <Switch label="Remove picture" name="remove_image" />
        </div>
      )}
      <Input label={product?.image_url ? "Replace picture" : "Picture"} name="image" type="file" accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG or WebP, up to 5 MB." className="py-1.5" />
      <Switch label="Active (available to sell)" name="is_active" defaultChecked={product?.is_active ?? true} />
    </>
  );
}

function productValues(form: FormData, withCategory: boolean): ProductInput {
  return {
    name: text(form, "product_name"),
    description: text(form, "description") || null,
    is_active: form.has("is_active"),
    // without the list there is no picker, so leave the category as it is
    ...(withCategory && {
      category_uuid: text(form, "category_uuid") || null,
      subcategory_uuid: text(form, "subcategory_uuid") || null,
    }),
  };
}

/** The chosen picture, or nothing: an empty file input still sends an empty file. */
function pickedImage(form: FormData) {
  const file = form.get("image");
  return file instanceof File && file.size > 0 ? file : null;
}

export function AddProduct({ canViewCategories, onClose }: { canViewCategories: boolean; onClose: () => void }) {
  const [create] = useCreateProductMutation();
  const [upload] = useUploadProductImageMutation();
  // if only the picture fails, trying again must not create the product twice
  const created = useRef<string>(undefined);
  const categories = useGetCategoriesQuery(undefined, { skip: !canViewCategories });
  const [rows, setRows] = useState([0]);

  return (
    <FormModal
      title="Add product"
      submitLabel="Add product"
      variant="create"
      onClose={onClose}
      onSubmit={async (form) => {
        created.current ??= (
          await create({
            ...productValues(form, Boolean(categories.data)),
            variants: rows.map((row) => variantValues(form, `${row}.`)),
          }).unwrap()
        ).uuid;
        const file = pickedImage(form);
        if (file) await upload({ uuid: created.current, file }).unwrap();
      }}
    >
      <ProductFields categories={categories.data} />
      {rows.map((row, index) => (
        <fieldset key={row} className="border-t border-line pt-3">
          <legend className="pr-2 text-xs font-semibold text-heading">Variant {index + 1}</legend>
          <VariantFields prefix={`${row}.`} />
          {rows.length > 1 && (
            <Button variant="ghost" size="sm" className="mt-2" icon={<Trash2 size={14} />} onClick={() => setRows(rows.filter((r) => r !== row))}>
              Remove variant {index + 1}
            </Button>
          )}
        </fieldset>
      ))}
      {rows.length < 100 && (
        <Button variant="outline" size="sm" icon={<Plus size={14} />} onClick={() => setRows([...rows, Math.max(...rows) + 1])}>
          Add another variant
        </Button>
      )}
    </FormModal>
  );
}

export function EditProduct({ uuid, canViewCategories, onClose }: { uuid: string; canViewCategories: boolean; onClose: () => void }) {
  const product = useGetProductQuery(uuid);
  const categories = useGetCategoriesQuery(undefined, { skip: !canViewCategories });
  const [update] = useUpdateProductMutation();
  const [upload] = useUploadProductImageMutation();
  const [removeImage] = useRemoveProductImageMutation();

  if (!product.data || categories.isLoading) {
    return (
      <Modal open onClose={onClose} title="Edit product">
        {product.error ? <Alert tone="danger">{errorMessage(product.error)}</Alert> : <Spinner />}
      </Modal>
    );
  }

  return (
    <FormModal
      title="Edit product"
      submitLabel="Save"
      onClose={onClose}
      onSubmit={async (form) => {
        await update({ uuid, ...productValues(form, Boolean(categories.data)) }).unwrap();
        const file = pickedImage(form);
        if (file) await upload({ uuid, file }).unwrap();
        else if (form.has("remove_image")) await removeImage(uuid).unwrap();
      }}
    >
      <ProductFields product={product.data} categories={categories.data} />
    </FormModal>
  );
}

/** Prices, discounts and stock of one product. */
export function ProductVariants({ uuid, canEdit, onClose }: { uuid: string; canEdit: boolean; onClose: () => void }) {
  const { data: product, error } = useGetProductQuery(uuid);
  const [create] = useCreateVariantMutation();
  const [update] = useUpdateVariantMutation();
  const [remove, { isLoading: removing }] = useDeleteVariantMutation();
  // "new", a variant being edited, or nothing
  const [form, setForm] = useState<Variant | "new" | null>(null);
  const [failure, setFailure] = useState("");
  const [deleting, setDeleting] = useState<Variant | null>(null);
  const editing = form === "new" ? undefined : (form ?? undefined);

  if (form) {
    return (
      <FormModal
        key={editing?.uuid ?? "new"}
        title={editing ? `Edit ${editing.name}` : "Add variant"}
        submitLabel={editing ? "Save" : "Add variant"}
        variant={editing ? "primary" : "create"}
        onClose={() => setForm(null)}
        onSubmit={(data) =>
          editing
            ? update({ product: uuid, uuid: editing.uuid, ...variantValues(data) }).unwrap()
            : create({ product: uuid, ...variantValues(data) }).unwrap()
        }
      >
        <VariantFields variant={editing} />
      </FormModal>
    );
  }

  const confirmRemove = async () => {
    setFailure("");
    try {
      await remove({ product: uuid, uuid: deleting!.uuid }).unwrap();
    } catch (e) {
      setFailure(errorMessage(e));
    }
    setDeleting(null);
  };

  return (
    <>
    <Modal open onClose={onClose} title={product ? `${product.name}: variants` : "Variants"}>
      {error && <Alert tone="danger">{errorMessage(error)}</Alert>}
      {failure && <Alert tone="danger">{failure}</Alert>}
      {!product && !error && <Spinner />}
      <ul className="divide-y divide-line text-[13px]">
        {product?.variants.map((variant) => (
          <li key={variant.uuid} className="flex items-center justify-between gap-3 py-2.5">
            <div>
              <p className="font-medium text-heading">{variant.name}</p>
              <p className="text-xs tabular-nums text-ink-secondary">
                {variant.discounted_price}
                {Number(variant.discount_percent) > 0 && ` (${variant.price} less ${Number(variant.discount_percent)}%)`}
                {` · ${variant.stock_quantity} in stock`}
                {variant.sku && ` · ${variant.sku}`}
              </p>
            </div>
            {canEdit && (
              <span className="flex gap-1">
                <IconButton label={`Edit ${variant.name}`} onClick={() => setForm(variant)}>
                  <Pencil size={15} />
                </IconButton>
                <IconButton label={`Delete ${variant.name}`} tone="danger" disabled={product.variants.length === 1} onClick={() => setDeleting(variant)}>
                  <Trash2 size={15} />
                </IconButton>
              </span>
            )}
          </li>
        ))}
      </ul>
      {canEdit && product && (
        <Button variant="create" size="sm" className="mt-3" icon={<Plus size={14} />} onClick={() => setForm("new")}>
          Add variant
        </Button>
      )}
    </Modal>
    <ConfirmDialog
      open={Boolean(deleting)}
      title="Delete variant"
      message={`Delete ${deleting?.name}?`}
      loading={removing}
      onConfirm={confirmRemove}
      onClose={() => setDeleting(null)}
    />
    </>
  );
}
