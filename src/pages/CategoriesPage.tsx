import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { FormModal } from "../components/FormModal";
import { PageHeader } from "../components/PageHeader";
import { Alert, Button, Card, ConfirmDialog, EmptyState, IconButton, Input, Spinner, Textarea } from "../components/ui";
import type { Me } from "../features/auth/authApi";
import {
  useCreateCategoryMutation,
  useCreateSubcategoryMutation,
  useDeleteCategoryMutation,
  useDeleteSubcategoryMutation,
  useGetCategoriesQuery,
  useUpdateCategoryMutation,
  useUpdateSubcategoryMutation,
  type Category,
  type Subcategory,
} from "../features/categories/categoriesApi";
import { errorMessage } from "../services/errorMessage";

/** `item` is set when editing; `parent` is set for subcategories. */
type Editing = { item?: Subcategory; parent?: Category; sub: boolean };

export function CategoriesPage() {
  const me = useOutletContext<Me>();
  const can = (code: string) => me.permissions.includes(code);
  const categories = useGetCategoriesQuery(undefined, { skip: !can("category.view") });
  const [removeCategory, { isLoading: removingCategory }] = useDeleteCategoryMutation();
  const [removeSubcategory, { isLoading: removingSubcategory }] = useDeleteSubcategoryMutation();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<{ item: Subcategory; sub: boolean } | null>(null);
  const [failure, setFailure] = useState("");

  if (!can("category.view")) return <Alert tone="warning">You do not have permission to view categories.</Alert>;
  if (categories.error) return <Alert tone="danger">{errorMessage(categories.error)}</Alert>;

  const confirmDelete = async () => {
    setFailure("");
    try {
      await (deleting!.sub ? removeSubcategory : removeCategory)(deleting!.item.uuid).unwrap();
    } catch (error) {
      setFailure(errorMessage(error));
    }
    setDeleting(null);
  };

  const actions = (item: Subcategory, sub: boolean) => (
    <span className="flex gap-1">
      {can("category.update") && (
        <IconButton label={`Edit ${item.name}`} onClick={() => setEditing({ item, sub })}>
          <Pencil size={15} />
        </IconButton>
      )}
      {can("category.delete") && (
        <IconButton label={`Delete ${item.name}`} tone="danger" onClick={() => setDeleting({ item, sub })}>
          <Trash2 size={15} />
        </IconButton>
      )}
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Categories"
        description="Group your products into categories and subcategories."
        action={
          can("category.create") && (
            <Button variant="create" icon={<Plus size={15} />} onClick={() => setEditing({ sub: false })}>
              Add category
            </Button>
          )
        }
      />
      {failure && <Alert tone="danger">{failure}</Alert>}
      {categories.isLoading && <Spinner />}
      {categories.data?.length === 0 && <EmptyState title="No categories yet" />}

      <div className="grid items-start gap-4 md:grid-cols-2">
        {categories.data?.map((category) => (
          <Card key={category.uuid}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-heading">{category.name}</h2>
                {category.description && <p className="mt-0.5 text-xs text-ink-secondary">{category.description}</p>}
              </div>
              {actions(category, false)}
            </div>
            <ul className="mt-3 divide-y divide-line border-t border-line text-[13px]">
              {category.subcategories.map((subcategory) => (
                <li key={subcategory.uuid} className="flex items-center justify-between gap-3 py-1.5">
                  <span>{subcategory.name}</span>
                  {actions(subcategory, true)}
                </li>
              ))}
            </ul>
            {can("category.create") && (
              <Button variant="ghost" size="sm" className="mt-2" icon={<Plus size={14} />} onClick={() => setEditing({ parent: category, sub: true })}>
                Add subcategory
              </Button>
            )}
          </Card>
        ))}
      </div>

      {editing && <CategoryForm {...editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.sub ? "Delete subcategory" : "Delete category"}
        message={`Delete ${deleting?.item.name}?`}
        loading={removingCategory || removingSubcategory}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function CategoryForm({ item, parent, sub, onClose }: Editing & { onClose: () => void }) {
  const [createCategory] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const [createSubcategory] = useCreateSubcategoryMutation();
  const [updateSubcategory] = useUpdateSubcategoryMutation();
  const kind = sub ? "subcategory" : "category";

  return (
    <FormModal
      title={item ? `Edit ${kind}` : parent ? `New subcategory in ${parent.name}` : "New category"}
      submitLabel={item ? "Save" : `Add ${kind}`}
      variant={item ? "primary" : "create"}
      onClose={onClose}
      onSubmit={(form) => {
        const body = {
          name: String(form.get("name")).trim(),
          description: String(form.get("description")).trim() || null,
        };
        if (item) return (sub ? updateSubcategory : updateCategory)({ uuid: item.uuid, ...body }).unwrap();
        if (parent) return createSubcategory({ category_uuid: parent.uuid, ...body }).unwrap();
        return createCategory(body).unwrap();
      }}
    >
      <Input label="Name" name="name" defaultValue={item?.name} maxLength={100} required />
      <Textarea label="Description" name="description" defaultValue={item?.description ?? ""} maxLength={2000} />
    </FormModal>
  );
}
