import {
  ArrowLeft,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { taka, Totals } from "../components/OrderDialogs";
import { PageHeader } from "../components/PageHeader";
import {
  Alert,
  Button,
  Card,
  IconButton,
  Input,
  Select,
  Spinner,
  Textarea,
} from "../components/ui";
import type { Me } from "../features/auth/authApi";
import {
  useCreateOrderMutation,
  useGetDeliveryChargesQuery,
} from "../features/orders/ordersApi";
import { useGetProductsQuery } from "../features/products/productsApi";
import { formValues } from "../lib/formValues";
import { errorMessage } from "../services/errorMessage";

type Choice = {
  uuid: string;
  product: string;
  variant: string;
  image: string | null;
  price: number;
  available: number;
};
type Line = Choice & { quantity: string };

const label = (item: Choice) => `${item.product} (${item.variant})`;

export function NewOrderPage() {
  const me = useOutletContext<Me>();
  // picking items needs the product list
  const allowed =
    me.permissions.includes("order.create") &&
    me.permissions.includes("product.view");
  const navigate = useNavigate();
  const [create, creating] = useCreateOrderMutation();
  const charges = useGetDeliveryChargesQuery(undefined, { skip: !allowed });
  const [search, setSearch] = useState("");
  // shortcut: lists the first 100 matches, the search box narrows them
  const products = useGetProductsQuery(
    { page: 1, limit: 100, ...(search.trim() && { search: search.trim() }) },
    { skip: !allowed },
  );
  const [lines, setLines] = useState<Line[]>([]);
  const [district, setDistrict] = useState("");
  const [failure, setFailure] = useState("");

  if (!allowed)
    return (
      <Alert tone="warning">You do not have permission to take orders.</Alert>
    );

  const choices: Choice[] = (products.data?.items ?? [])
    .filter((product) => product.is_active)
    .flatMap((product) =>
      product.variants.map((variant) => ({
        uuid: variant.uuid,
        product: product.name,
        variant: variant.name,
        image: product.image_url,
        price: Number(variant.final_price),
        available: variant.stock_quantity - variant.reserved_quantity,
      })),
    );

  const own = charges.data?.districts.find(
    (entry) => entry.district === district,
  )?.charge;
  const charge = district
    ? (own ?? charges.data?.default_charge ?? null)
    : null;
  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * Number(line.quantity),
    0,
  );
  const count = lines.reduce((sum, line) => sum + Number(line.quantity), 0);

  const setQuantity = (uuid: string, quantity: string) =>
    setLines(lines.map((l) => (l.uuid === uuid ? { ...l, quantity } : l)));
  const add = (choice: Choice) => {
    const line = lines.find((l) => l.uuid === choice.uuid);
    if (!line) return setLines([...lines, { ...choice, quantity: "1" }]);
    setQuantity(
      choice.uuid,
      String(Math.min(Number(line.quantity) + 1, choice.available)),
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFailure("");
    if (lines.length === 0) return setFailure("Add at least one item.");
    const text = formValues(
      new FormData(event.currentTarget),
      "customer_name",
      "customer_phone",
      "thana",
      "address",
      "note",
    );
    const result = await create({
      customer_name: text.customer_name,
      customer_phone: text.customer_phone,
      district,
      thana: text.thana,
      address: text.address,
      note: text.note ?? null,
      items: lines.map((line) => ({
        variant_uuid: line.uuid,
        quantity: Number(line.quantity),
      })),
    });
    if (result.data) navigate(`/orders/${result.data.uuid}`);
    else setFailure(errorMessage(result.error));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 self-start text-[13px] text-ink-secondary hover:text-ink"
      >
        <ArrowLeft size={14} aria-hidden /> All orders
      </Link>
      <PageHeader
        title="New order"
        description="Pick the items, then say who gets them and where."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Card
            title="Items"
            description="Search and click a product to add it. Click again to add one more."
          >
            {(products.error || charges.error) && (
              <Alert tone="danger">
                {errorMessage(products.error ?? charges.error)}
              </Alert>
            )}
            <Input
              aria-label="Find a product"
              type="search"
              placeholder="Search products"
              icon={<Search size={15} />}
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
              // Enter here must not place the order
              onKeyDown={(event) =>
                event.key === "Enter" && event.preventDefault()
              }
            />
            <ul
              aria-label="Products"
              className="mt-3 max-h-64 divide-y divide-line overflow-y-auto rounded-lg border border-line"
            >
              {products.isFetching && !products.data && (
                <li className="flex justify-center p-4">
                  <Spinner />
                </li>
              )}
              {products.data && choices.length === 0 && (
                <li className="p-4 text-center text-[13px] text-ink-secondary">
                  No products found.
                </li>
              )}
              {choices.map((choice) => {
                const inCart = lines.find((l) => l.uuid === choice.uuid);
                const full = choice.available <= Number(inCart?.quantity ?? 0);
                return (
                  <li key={choice.uuid}>
                    <button
                      type="button"
                      disabled={full}
                      onClick={() => add(choice)}
                      aria-label={`Add ${label(choice)}`}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Thumb src={choice.image} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">
                          {choice.product}
                        </span>
                        <span className="block text-xs text-ink-secondary">
                          {choice.variant} ·{" "}
                          {choice.available > 0
                            ? `${choice.available} available`
                            : "Out of stock"}
                        </span>
                      </span>
                      <span className="text-[13px] tabular-nums text-ink">
                        {taka(choice.price)}
                      </span>
                      <span
                        className="flex size-6 items-center justify-center rounded-md border border-line text-ink-secondary"
                        aria-hidden
                      >
                        {inCart ? (
                          <span className="text-[11px] font-semibold text-ink">
                            {inCart.quantity}
                          </span>
                        ) : (
                          <Plus size={13} />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <h3 className="mb-1 mt-5 text-xs font-medium text-ink-secondary">
              In this order
            </h3>
            {lines.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-line-strong py-6 text-center text-[13px] text-ink-secondary">
                <ShoppingCart size={18} aria-hidden />
                Nothing added yet.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {lines.map((line) => (
                  <li
                    key={line.uuid}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <Thumb src={line.image} />
                    <span className="min-w-0 flex-1 basis-40">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {line.product}
                      </span>
                      <span className="block text-xs text-ink-secondary">
                        {line.variant} · {taka(line.price)} each
                      </span>
                    </span>
                    <div className="ml-auto flex items-center gap-3">
                      <div className="flex items-center rounded-lg border border-line-strong">
                        <IconButton
                          label={`One less ${label(line)}`}
                          disabled={Number(line.quantity) <= 1}
                          onClick={() =>
                            setQuantity(
                              line.uuid,
                              String(Number(line.quantity) - 1),
                            )
                          }
                        >
                          <Minus size={13} />
                        </IconButton>
                        <input
                          aria-label={`Quantity of ${label(line)}`}
                          type="number"
                          min={1}
                          max={Math.min(line.available, 10000)}
                          step={1}
                          required
                          value={line.quantity}
                          onChange={(event) =>
                            setQuantity(line.uuid, event.target.value)
                          }
                          className="w-10 bg-transparent text-center text-[13px] tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <IconButton
                          label={`One more ${label(line)}`}
                          disabled={Number(line.quantity) >= line.available}
                          onClick={() =>
                            setQuantity(
                              line.uuid,
                              String(Number(line.quantity) + 1),
                            )
                          }
                        >
                          <Plus size={13} />
                        </IconButton>
                      </div>
                      <span className="w-24 text-right text-[13px] font-medium tabular-nums text-ink">
                        {taka(line.price * Number(line.quantity))}
                      </span>
                      <IconButton
                        label={`Remove ${label(line)}`}
                        tone="danger"
                        onClick={() =>
                          setLines(lines.filter((l) => l.uuid !== line.uuid))
                        }
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Customer">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Name"
                name="customer_name"
                maxLength={100}
                required
              />
              <Input
                label="Phone"
                name="customer_phone"
                type="tel"
                placeholder="01712345678"
                pattern="\+?\d{6,15}"
                title="Digits only, e.g. 01712345678"
                required
              />
            </div>
          </Card>

          <Card title="Delivery">
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="District"
                  required
                  value={district}
                  placeholder="Choose…"
                  onChange={(event) => setDistrict(event.target.value)}
                  options={(charges.data?.districts ?? []).map((entry) => ({
                    value: entry.district,
                    label: entry.district,
                  }))}
                />
                <Input label="Thana" name="thana" maxLength={100} required />
              </div>
              <Textarea
                label="Full address"
                name="address"
                placeholder="House, road, area"
                minLength={5}
                maxLength={500}
                required
              />
              <Textarea
                label="Note (optional)"
                name="note"
                placeholder="Anything the delivery person should know"
                maxLength={2000}
                rows={2}
              />
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-20">
          <Card title="Summary">
            <div className="flex flex-col gap-4">
              <p className="flex items-center gap-2 text-[13px] text-ink-secondary">
                <Package size={15} aria-hidden />
                {count === 0
                  ? "No items"
                  : `${count} ${count === 1 ? "item" : "items"}`}
                {district && ` · to ${district}`}
              </p>
              <Totals
                subtotal={subtotal}
                charge={charge}
                total={subtotal + Number(charge ?? 0)}
              />
              {district && charges.data && charge === null && (
                <Alert tone="warning">
                  No delivery charge is set for {district}. Set it under Orders
                  → Delivery charges.
                </Alert>
              )}
              {failure && <Alert tone="danger">{failure}</Alert>}
              <Button type="submit" size="lg" loading={creating.isLoading}>
                Place order
              </Button>
              <p className="text-center text-xs text-ink-secondary">
                The items are held for this order until it is sent or cancelled.
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </form>
  );
}

function Thumb({ src }: { src: string | null }) {
  return src ? (
    <img
      src={src}
      alt=""
      className="size-9 shrink-0 rounded-md border border-line bg-white object-contain"
    />
  ) : (
    <span
      className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-muted"
      aria-hidden
    >
      <Package size={15} />
    </span>
  );
}
