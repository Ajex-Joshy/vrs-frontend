import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Car, CreditCard, LayoutDashboard, LogOut, Shield, CalendarRange } from "lucide-react";
import { useLogout, useSession } from "@/features/auth/auth-query";

export function AppLayout() {
  const sessionQuery = useSession();
  const logout = useLogout();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const user = sessionQuery.data;

  const signOut = async () => {
    logout();
    await navigate({ to: "/login" });
  };

  return (
    <div className="shell">
      <aside className="sidebar stack">
        <div>
          <h1 style={{ margin: 0, fontSize: "1.1rem" }}>Vehicle Rental</h1>
          <p style={{ marginTop: "0.35rem", color: "#b7e9db" }}>{user?.email}</p>
          <span className="tag">{user?.role}</span>
        </div>

        <nav className="stack" style={{ gap: "0.4rem" }}>
          {user?.role === "ADMIN" ? (
            <Link to="/app" className={pathname === "/app" ? "active" : ""}>
              <LayoutDashboard size={16} /> Dashboard
            </Link>
          ) : null}
          <Link to="/app/vehicles" className={pathname === "/app/vehicles" ? "active" : ""}>
            <Car size={16} /> Vehicles
          </Link>
          <Link to="/app/rentals" className={pathname === "/app/rentals" ? "active" : ""}>
            <CalendarRange size={16} /> Rentals
          </Link>
          <Link to="/app/payments" className={pathname === "/app/payments" ? "active" : ""}>
            <CreditCard size={16} /> Payments
          </Link>
          {user?.role === "ADMIN" ? (
            <Link to="/app/admin/vehicles/new" className={pathname === "/app/admin/vehicles/new" ? "active" : ""}>
              <Shield size={16} /> Admin: New Vehicle
            </Link>
          ) : null}
        </nav>

        <button className="secondary" onClick={signOut}>
          <span className="row"><LogOut size={15} /> Sign out</span>
        </button>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
