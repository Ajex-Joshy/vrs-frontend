import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/ui/page-header";
import { listPayments } from "@/features/payments/api";

export function PaymentsPage() {
  const paymentsQuery = useQuery({ queryKey: ["payments"], queryFn: listPayments });

  return (
    <div className="stack">
      <section className="panel stack">
        <PageHeader title="Recent Payments" subtitle="Latest 20 payments" />
        {paymentsQuery.data ? (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Rental</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Method</th>
              </tr>
            </thead>
            <tbody>
              {paymentsQuery.data.data.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.id.slice(0, 8)}...</td>
                  <td>{payment.rentalId.slice(0, 8)}...</td>
                  <td>{payment.amount}</td>
                  <td>{payment.status}</td>
                  <td>{payment.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  );
}
