import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { queryClient } from "@/lib/query-client";
import { sessionQueryOptions } from "@/features/auth/auth-query";
import type { Role } from "@/lib/types";
import { AppLayout } from "@/routes/app-layout";
import { LoginPage } from "@/routes/login-page";
import { RegisterPage } from "@/routes/register-page";
import { DashboardPage } from "@/routes/dashboard-page";
import { VehiclesPage } from "@/routes/vehicles-page";
import { RentalsPage } from "@/routes/rentals-page";
import { PaymentsPage } from "@/routes/payments-page";
import { AdminNewVehiclePage } from "@/routes/admin-new-vehicle-page";

interface RouterContext {
  queryClient: typeof queryClient;
}

const requireAuth = async (roles?: Role[]) => {
  const session = await queryClient.fetchQuery(sessionQueryOptions());

  if (!session) {
    throw redirect({ to: "/login" });
  }

  if (roles && !roles.includes(session.role)) {
    throw redirect({ to: "/app" });
  }
};

const redirectWhenAuthenticated = async () => {
  const session = await queryClient.fetchQuery(sessionQueryOptions());
  if (session) {
    throw redirect({ to: "/app" });
  }
};

const rootRoute = createRootRoute<RouterContext>({
  component: () => <Outlet />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  beforeLoad: redirectWhenAuthenticated,
  component: LoginPage,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: async () => {
    const session = await queryClient.ensureQueryData(sessionQueryOptions());
    throw redirect({ to: session ? "/app" : "/login" });
  },
  component: () => null,
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  beforeLoad: redirectWhenAuthenticated,
  component: RegisterPage,
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app",
  beforeLoad: () => requireAuth(),
  component: AppLayout,
});

const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  component: DashboardPage,
});

const vehiclesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/vehicles",
  component: VehiclesPage,
});

const rentalsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/rentals",
  component: RentalsPage,
});

const paymentsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/payments",
  component: PaymentsPage,
});

const adminNewVehicleRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/admin/vehicles/new",
  beforeLoad: () => requireAuth(["ADMIN"]),
  component: AdminNewVehiclePage,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  loginRoute,
  registerRoute,
  appRoute.addChildren([
    dashboardRoute,
    vehiclesRoute,
    rentalsRoute,
    paymentsRoute,
    adminNewVehicleRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  context: {
    queryClient,
  },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
