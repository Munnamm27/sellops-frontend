import { Boxes, LayoutDashboard, Settings, ShoppingCart, Truck, Users, type LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  to: string;
  /** permission needed to see it; without one, everyone signed in sees it */
  permission?: string;
};

export type NavSection = { label: string; icon: LucideIcon; items: NavItem[] };

export const sections: NavSection[] = [
  { label: "Dashboard", icon: LayoutDashboard, items: [{ label: "Home", to: "/" }] },
  {
    label: "Inventory",
    icon: Boxes,
    items: [
      { label: "Products", to: "/inventory/products" },
      { label: "Categories", to: "/inventory/categories" },
      { label: "Stock", to: "/inventory/stock" },
    ],
  },
  {
    label: "Orders",
    icon: ShoppingCart,
    items: [
      { label: "All orders", to: "/orders" },
      { label: "Returns", to: "/orders/returns" },
    ],
  },
  {
    label: "Delivery",
    icon: Truck,
    items: [
      { label: "Deliveries", to: "/delivery" },
      { label: "Delivery men", to: "/delivery/riders" },
    ],
  },
  {
    label: "Team",
    icon: Users,
    items: [
      { label: "Users", to: "/team/users", permission: "user.view" },
      { label: "Roles & permissions", to: "/team/roles", permission: "role.view" },
    ],
  },
  {
    label: "Settings",
    icon: Settings,
    items: [
      { label: "Organization", to: "/settings/organization", permission: "organization.view" },
      { label: "Components", to: "/settings/components" },
    ],
  },
];

/** Only what this user may open; sections with nothing left are dropped. */
export function visibleSections(permissions: string[]): NavSection[] {
  return sections
    .map((section) => ({ ...section, items: section.items.filter((item) => !item.permission || permissions.includes(item.permission)) }))
    .filter((section) => section.items.length > 0);
}
