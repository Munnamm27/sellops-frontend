import { LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { Alert, Avatar, Button, IconButton, Spinner, ThemeToggle } from "../components/ui";
import { useGetMeQuery, useLogoutMutation } from "../features/auth/authApi";
import { signedOut } from "../features/auth/authSlice";
import { baseApi } from "../services/baseApi";
import { errorMessage } from "../services/errorMessage";
import { visibleSections } from "./nav";
import { Sidebar } from "./Sidebar";

/** Frame around every signed-in page. Sends visitors without a session to /login. */
export function AppLayout() {
  const tokens = useAppSelector((state) => state.auth.tokens);
  const location = useLocation();
  const dispatch = useAppDispatch();
  const [logout] = useLogoutMutation();
  const { data: me, error, refetch } = useGetMeQuery(undefined, { skip: !tokens });
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar") === "collapsed");
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!tokens) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  const signOut = async () => {
    await logout({ refresh_token: tokens.refresh_token });
    dispatch(signedOut());
    // so the next person to sign in does not see this user's cached data
    dispatch(baseApi.util.resetApiState());
  };

  if (!me) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4">
        {error ? (
          <>
            <Alert tone="danger">{errorMessage(error)}</Alert>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={refetch}>
                Try again
              </Button>
              <Button variant="outline" onClick={signOut}>
                Sign out
              </Button>
            </div>
          </>
        ) : (
          <Spinner size="lg" />
        )}
      </div>
    );
  }

  const toggleCollapsed = () => {
    localStorage.setItem("sidebar", collapsed ? "open" : "collapsed");
    setCollapsed(!collapsed);
  };

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        sections={visibleSections(me.permissions)}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-line bg-card px-4">
          <IconButton label="Open menu" onClick={() => setMobileOpen(true)} className="lg:hidden">
            <Menu size={18} />
          </IconButton>
          <span className="truncate text-[13px] font-semibold text-heading">{me.organization?.name ?? "SellOps platform"}</span>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <Avatar name={me.name} />
            <div className="hidden leading-tight sm:block">
              <p className="text-[13px] font-medium text-ink">{me.name}</p>
              <p className="text-xs text-ink-secondary">{me.role?.name ?? "Superadmin"}</p>
            </div>
            <IconButton label="Sign out" onClick={signOut}>
              <LogOut size={16} />
            </IconButton>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">
          <Outlet context={me} />
        </main>
      </div>
    </div>
  );
}
