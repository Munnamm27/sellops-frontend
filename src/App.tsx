import { Hammer } from "lucide-react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router";
import { Button, EmptyState } from "./components/ui";
import { AppLayout } from "./layout/AppLayout";
import { sections } from "./layout/nav";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ComponentShowcase } from "./pages/ComponentShowcase";
import { DeliveryChargesPage } from "./pages/DeliveryChargesPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { MyOrganizationPage } from "./pages/MyOrganizationPage";
import { OrderPage } from "./pages/OrderPage";
import { NewOrderPage } from "./pages/NewOrderPage";
import { OrdersPage } from "./pages/OrdersPage";
import { PaymentGatewayPage } from "./pages/PaymentGatewayPage";
import { PaymentsPage } from "./pages/PaymentsPage";
import { FaqPage } from "./pages/FaqPage";
import { BotPromptsPage } from "./pages/BotPromptsPage";
import { TestChatPage } from "./pages/TestChatPage";
import { ConversationsPage } from "./pages/ConversationsPage";
import { OrganizationsPage } from "./pages/OrganizationsPage";
import { PasswordPage } from "./pages/PasswordPage";
import { PaymentMethodsPage } from "./pages/PaymentMethodsPage";
import { ProductsPage } from "./pages/ProductsPage";
import { RolesMatrixPage } from "./pages/RolesMatrixPage";
import { StockPage } from "./pages/StockPage";
import { UsersPage } from "./pages/UsersPage";

/** Stands in for menu entries whose page is not built yet. */
function Placeholder() {
  const { pathname } = useLocation();
  const page = sections.flatMap((section) => section.items).find((item) => item.to === pathname);
  return (
    <EmptyState
      icon={<Hammer size={20} />}
      title={page ? `${page.label} is not built yet` : "Page not found"}
      action={
        <Link to="/">
          <Button variant="outline" tabIndex={-1}>
            Back to home
          </Button>
        </Link>
      }
    />
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/payment/gateway" element={<PaymentGatewayPage />} />
        {/* the component gallery needs no sign-in */}
        <Route path="/settings/components" element={<ComponentShowcase />} />
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/inventory/products" element={<ProductsPage />} />
          <Route path="/inventory/categories" element={<CategoriesPage />} />
          <Route path="/inventory/stock" element={<StockPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/delivery-charges" element={<DeliveryChargesPage />} />
          <Route path="/orders/payment-methods" element={<PaymentMethodsPage />} />
          {/* without this, "returns" would be read as an order uuid */}
          <Route path="/orders/returns" element={<Placeholder />} />
          <Route path="/orders/payments" element={<PaymentsPage />} />
          <Route path="/ai/conversations" element={<ConversationsPage />} />
          <Route path="/ai/test-chat" element={<TestChatPage />} />
          <Route path="/ai/faq" element={<FaqPage />} />
          <Route path="/ai/prompts" element={<BotPromptsPage />} />
          <Route path="/orders/new" element={<NewOrderPage />} />
          <Route path="/orders/:uuid" element={<OrderPage />} />
          <Route path="/team/users" element={<UsersPage />} />
          <Route path="/team/roles" element={<RolesMatrixPage />} />
          <Route path="/platform/organizations" element={<OrganizationsPage />} />
          <Route path="/settings/organization" element={<MyOrganizationPage />} />
          <Route path="/settings/password" element={<PasswordPage />} />
          <Route path="*" element={<Placeholder />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
