import { Bot, Boxes, Building2, LayoutDashboard, Settings, ShoppingCart, Truck, Users, type LucideIcon } from "lucide-react";
import type { Me } from "../features/auth/authApi";

export type NavItem = {
  label: string;
  to: string;
  /** permission needed to see it; without one, everyone signed in sees it */
  permission?: string;
  superadminOnly?: boolean;
};

export type NavSection = { label: string; icon: LucideIcon; items: NavItem[] };

export const sections: NavSection[] = [
  { label: "Dashboard", icon: LayoutDashboard, items: [{ label: "Home", to: "/" }] },
  {
    label: "Inventory",
    icon: Boxes,
    items: [
      { label: "Products", to: "/inventory/products", permission: "product.view" },
      { label: "Categories", to: "/inventory/categories", permission: "category.view" },
      { label: "Stock", to: "/inventory/stock", permission: "stock.view" },
    ],
  },
  {
    label: "Orders",
    icon: ShoppingCart,
    items: [
      { label: "All orders", to: "/orders", permission: "order.view" },
      { label: "Payments", to: "/orders/payments", permission: "order.view" },
      { label: "Delivery charges", to: "/orders/delivery-charges", permission: "order.view" },
      { label: "Payment methods", to: "/orders/payment-methods", permission: "order.view" },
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
    label: "AI agent",
    icon: Bot,
    items: [
      { label: "Conversations", to: "/ai/conversations", permission: "conversation.view" },
      { label: "Test chat", to: "/ai/test-chat", permission: "facebook_page.view" },
      { label: "FAQ", to: "/ai/faq", permission: "faq.view" },
      { label: "Prompts", to: "/ai/prompts", permission: "bot_prompt.view" },
    ],
  },
  { label: "Platform", icon: Building2, items: [{ label: "Organizations", to: "/platform/organizations", superadminOnly: true }] },
  {
    label: "Settings",
    icon: Settings,
    items: [
      { label: "Organization", to: "/settings/organization", permission: "organization.view" },
      { label: "Password", to: "/settings/password" },
      { label: "Components", to: "/settings/components" },
    ],
  },
];

/** Only what this user may open; sections with nothing left are dropped. */
export function visibleSections(me: Me): NavSection[] {
  const allowed = (item: NavItem) => (item.superadminOnly ? me.is_superadmin : !item.permission || me.permissions.includes(item.permission));
  return sections.map((section) => ({ ...section, items: section.items.filter(allowed) })).filter((section) => section.items.length > 0);
}
