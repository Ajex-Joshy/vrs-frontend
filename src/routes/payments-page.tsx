import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { listPayments } from "@/features/payments/api";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { getNumberParam, readSearchParams, replaceSearchParams } from "@/lib/url-search";

export function PaymentsPage() {
  const initialSearchParams = readSearchParams();
  const [page, setPage] = useState(() => getNumberParam(initialSearchParams, "page", 1));
  const [limit, setLimit] = useState(() => getNumberParam(initialSearchParams, "limit", 20));

  const paymentsQuery = useQuery({
    queryKey: ["payments", { page, limit }],
    queryFn: () => listPayments({ page, limit }),
  });

  const onLimitChange = (nextLimit: number) => {
    setLimit(nextLimit);
    setPage(1);
  };

  useEffect(() => {
    replaceSearchParams({ page, limit });
  }, [limit, page]);

  return (
    <div className="stack">
      <section className="panel stack">
        <PageHeader title="Recent Payments" subtitle="Latest 20 payments" />
        {paymentsQuery.isLoading ? <p>Loading payments...</p> : null}
        {paymentsQuery.error ? <p className="error">{paymentsQuery.error.message}</p> : null}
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
        {paymentsQuery.data ? (
          <PaginationControls
            page={page}
            limit={limit}
            total={paymentsQuery.data.total}
            onPageChange={setPage}
            onLimitChange={onLimitChange}
            isLoading={paymentsQuery.isFetching}
          />
        ) : null}
      </section>
    </div>
  );
}
