import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSession } from "@/features/auth/auth-query";
import { listVehicles } from "@/features/vehicles/api";
import { listRentals } from "@/features/rentals/api";
import { listPayments } from "@/features/payments/api";

const statusColors: Record<string, string> = {
  PENDING: "#d97706",
  ACTIVE: "#0ea5e9",
  COMPLETED: "#16a34a",
  CANCELLED: "#dc2626",
};

export function DashboardPage() {
  const session = useSession();
  const isAdmin = session.data?.role === "ADMIN";
  const vehicles = useQuery({ queryKey: ["vehicles"], queryFn: listVehicles });
  const rentals = useQuery({ queryKey: ["rentals"], queryFn: listRentals });
  const payments = useQuery({ queryKey: ["payments"], queryFn: listPayments });
  const paymentTotal = payments.data?.data.reduce((sum, item) => sum + item.amount, 0) ?? 0;

  const rentalStatusData = Object.entries(
    (rentals.data?.data ?? []).reduce<Record<string, number>>((acc, rental) => {
      acc[rental.status] = (acc[rental.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const paymentTrendData = (payments.data?.data ?? [])
    .slice()
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((payment) => ({
      label: new Date(payment.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      }),
      amount: payment.amount,
    }));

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
          <h3 style={{ margin: "0.25rem 0 0" }}>{paymentTotal.toFixed(2)}</h3>
        </div>
      </section>

      {vehicles.error ? <p className="error">Vehicles: {vehicles.error.message}</p> : null}
      {rentals.error ? <p className="error">Rentals: {rentals.error.message}</p> : null}
      {payments.error ? <p className="error">Payments: {payments.error.message}</p> : null}

      <section className="grid cols-2">
        <div className="panel">
          <h3 style={{ margin: "0 0 0.5rem" }}>Rental Status Mix</h3>
          <p style={{ margin: "0 0 1rem", color: "#4b6776" }}>
            Distribution of rentals by current lifecycle status.
          </p>
          <div style={{ width: "100%", height: 280 }}>
            {rentalStatusData.length ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={rentalStatusData} dataKey="value" nameKey="name" outerRadius={92}>
                    {rentalStatusData.map((entry) => (
                      <Cell key={entry.name} fill={statusColors[entry.name] ?? "#64748b"} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ color: "#4b6776" }}>No rental data available.</p>
            )}
          </div>
        </div>

        <div className="panel">
          <h3 style={{ margin: "0 0 0.5rem" }}>Payment Trend</h3>
          <p style={{ margin: "0 0 1rem", color: "#4b6776" }}>
            Payment amount progression across recent transactions.
          </p>
          <div style={{ width: "100%", height: 280 }}>
            {paymentTrendData.length ? (
              <ResponsiveContainer>
                <BarChart data={paymentTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ color: "#4b6776" }}>No payment data available.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
