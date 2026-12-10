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
    <div className="flex min-h-dvh bg-surface">
      <Sidebar
        sections={visibleSections(me)}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      {/* on large screens the page sits on a raised panel inside the grey frame */}
      <div className="flex min-w-0 flex-1 flex-col bg-card lg:my-2 lg:mr-2 lg:h-[calc(100dvh-1rem)] lg:overflow-y-auto lg:rounded-xl lg:border lg:border-line lg:shadow-card">
        <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-card/85 px-4 backdrop-blur md:px-6">
          <IconButton label="Open menu" onClick={() => setMobileOpen(true)} className="lg:hidden">
            <Menu size={18} />
          </IconButton>
          <span className="truncate text-[13px] font-medium text-ink-secondary">{me.organization?.name ?? "SellOps platform"}</span>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <span className="mx-1 h-4 w-px bg-line" aria-hidden />
            <div className="flex items-center gap-2 pl-1">
              <Avatar name={me.name} size="sm" />
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-medium text-ink">{me.name}</p>
                <p className="text-[11px] text-ink-secondary">{me.role?.name ?? "Superadmin"}</p>
              </div>
            </div>
            <IconButton label="Sign out" onClick={signOut} className="ml-1">
              <LogOut size={15} />
            </IconButton>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          <Outlet context={me} />
        </main>
      </div>
    </div>
  );
}
