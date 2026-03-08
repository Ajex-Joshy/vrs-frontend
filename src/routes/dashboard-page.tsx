import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/features/auth/auth-query";
import { listVehicles } from "@/features/vehicles/api";
import { listRentals } from "@/features/rentals/api";
import { listPayments } from "@/features/payments/api";

export function DashboardPage() {
  const session = useSession();
  const isAdmin = session.data?.role === "ADMIN";
  const vehicles = useQuery({ queryKey: ["vehicles"], queryFn: listVehicles });
  const rentals = useQuery({ queryKey: ["rentals"], queryFn: listRentals });
  const payments = useQuery({ queryKey: ["payments"], queryFn: listPayments });

  return (
    <div className="stack">
      <h2 style={{ margin: 0 }}>{isAdmin ? "Operations Dashboard" : "My Dashboard"}</h2>
      <p style={{ margin: 0, color: "#4b6776" }}>
        {isAdmin
          ? "Live snapshot of fleet, rentals and billing."
          : "Snapshot of your rentals, payments and available vehicles."}
      </p>

      <section className="kpis">
        <div className="kpi">
          <p style={{ margin: 0, opacity: 0.8 }}>Vehicles</p>
          <h3 style={{ margin: "0.25rem 0 0" }}>{vehicles.data?.total ?? "-"}</h3>
        </div>
        <div className="kpi">
          <p style={{ margin: 0, opacity: 0.8 }}>Rentals</p>
          <h3 style={{ margin: "0.25rem 0 0" }}>{rentals.data?.total ?? "-"}</h3>
        </div>
        <div className="kpi">
          <p style={{ margin: 0, opacity: 0.8 }}>Payments</p>
          <h3 style={{ margin: "0.25rem 0 0" }}>{payments.data?.total ?? "-"}</h3>
        </div>
        <div className="kpi">
          <p style={{ margin: 0, opacity: 0.8 }}>
            {isAdmin ? "Revenue (visible page)" : "My Payment Total"}
          </p>
          <h3 style={{ margin: "0.25rem 0 0" }}>
            {payments.data?.data.reduce((sum, item) => sum + item.amount, 0).toFixed(2) ?? "-"}
          </h3>
        </div>
      </section>
    </div>
  );
}
