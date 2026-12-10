import { Package, Pencil, Plus, Search, ShoppingCart, Trash2, Truck } from "lucide-react";
import { useState } from "react";
import {
  Alert, Avatar, Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState, IconButton, Input, Logo,
  Modal, Pagination, Select, Skeleton, Spinner, StatCard, Switch, Table, Textarea, ThemeToggle, type BadgeTone,
} from "../components/ui";

type Order = { id: string; customer: string; status: string; tone: BadgeTone; total: number };

const orders: Order[] = [
  { id: "#000124", customer: "Nusrat Jahan", status: "Delivered", tone: "success", total: 2450 },
  { id: "#000123", customer: "Rafiq Islam", status: "In delivery", tone: "info", total: 980 },
  { id: "#000122", customer: "Sadia Akter", status: "Pending", tone: "warning", total: 12300 },
  { id: "#000121", customer: "Tanvir Ahmed", status: "Cancelled", tone: "danger", total: 560 },
];

export function ComponentShowcase() {
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [page, setPage] = useState(1);

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-5 p-4 md:p-8">
      <header className="flex items-center justify-between">
        <h1 className="sr-only">SellOps components</h1>
        <Logo />
        <div className="flex items-center gap-2">
          <Badge tone="warning">Component library</Badge>
          <ThemeToggle />
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Orders today" value="128" hint="12 waiting for delivery" icon={<ShoppingCart size={16} />} />
        <StatCard label="Products in stock" value="1,942" icon={<Package size={16} />} />
        <StatCard label="Out for delivery" value="37" icon={<Truck size={16} />} />
      </div>

      <Card title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="create" icon={<Plus size={15} />}>New order</Button>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <IconButton label="Edit">
            <Pencil size={15} />
          </IconButton>
          <IconButton label="Delete" tone="danger">
            <Trash2 size={15} />
          </IconButton>
        </div>
      </Card>

      <Card title="Badges, avatars and spinners">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Draft</Badge>
          <Badge tone="info" dot>In delivery</Badge>
          <Badge tone="success" dot>Delivered</Badge>
          <Badge tone="warning" dot>Pending</Badge>
          <Badge tone="danger" dot>Cancelled</Badge>
          <Badge tone="purple">Owner</Badge>
          <Avatar name="Mahmud Hasan" />
          <Avatar name="Sadia" size="sm" />
          <Spinner size="sm" className="text-brand" />
          <Spinner className="text-brand" />
          <Spinner size="lg" className="text-accent" />
        </div>
      </Card>

      <Card title="Form controls">
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Email or phone" placeholder="you@shop.com" />
          <Input label="Search" placeholder="Search orders" icon={<Search size={15} />} />
          <Input label="Password" type="password" error="Use at least 8 characters" defaultValue="123" />
          <Select label="Role" placeholder="Pick a role" options={[{ value: "manager", label: "Manager" }, { value: "staff", label: "Staff" }]} />
          <Textarea label="Address" hint="Shown on delivery slips" />
          <Input label="Disabled" disabled defaultValue="Read only" />
          <Checkbox label="View orders" description="order.view" defaultChecked />
          <Switch label="Account active" defaultChecked />
        </div>
      </Card>

      <Card title="Alerts">
        <div className="flex flex-col gap-2">
          <Alert>Permissions apply on the next request.</Alert>
          <Alert tone="success">Order saved.</Alert>
          <Alert tone="warning">Stock is running low on 3 products.</Alert>
          <Alert tone="danger" title="Could not sign in">Check your email and password.</Alert>
        </div>
      </Card>

      <Card
        title="Table and pagination"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>Open confirm</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Table
            rows={orders}
            rowKey={(order) => order.id}
            columns={[
              { header: "Order", cell: (order) => <span className="font-medium text-brand-dark">{order.id}</span> },
              { header: "Customer", cell: (order) => order.customer },
              { header: "Status", cell: (order) => <Badge tone={order.tone} dot>{order.status}</Badge> },
              { header: "Total (৳)", cell: (order) => order.total.toLocaleString("en-US"), numeric: true },
            ]}
          />
          <Pagination meta={{ currentPage: page, totalPages: 5, totalItems: 48, itemCount: 4, itemsPerPage: 10 }} onPageChange={setPage} />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Empty state">
          <EmptyState title="No products yet" description="Add your first product to start taking orders." action={<Button variant="create" size="sm" icon={<Plus size={14} />}>Add product</Button>} />
        </Card>
        <Card title="Loading">
          <div className="flex flex-col gap-3">
            <Skeleton className="w-3/4" />
            <Skeleton />
            <Skeleton className="w-1/2" />
          </div>
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add user"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="create" onClick={() => setModalOpen(false)}>Add user</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Input label="Name" />
          <Input label="Phone" />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete user?"
        message="They will no longer be able to sign in."
        onConfirm={() => setConfirmOpen(false)}
        onClose={() => setConfirmOpen(false)}
      />
    </main>
  );
}
