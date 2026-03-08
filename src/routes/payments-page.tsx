import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/ui/page-header";
import { FormField } from "@/components/ui/form-field";
import { useSession } from "@/features/auth/auth-query";
import { createPayment, listPayments } from "@/features/payments/api";

const paymentSchema = z.object({
  rentalId: z.string().min(1, "Rental ID is required"),
  amount: z.coerce.number().positive("Amount should be greater than 0"),
  method: z.string().min(1, "Payment method is required"),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const session = useSession();
  const isAdmin = session.data?.role === "ADMIN";
  const paymentsQuery = useQuery({ queryKey: ["payments"], queryFn: listPayments });

  const createMutation = useMutation({
    mutationFn: createPayment,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    await createMutation.mutateAsync(values);
    reset();
  });

  return (
    <div className={isAdmin ? "grid cols-2" : "stack"}>
      {isAdmin ? (
        <section className="panel stack">
          <PageHeader title="Record Payment" subtitle="Attach a payment to a rental" />
          <form className="stack" onSubmit={onSubmit}>
            <FormField label="Rental ID" error={errors.rentalId?.message}>
              <input {...register("rentalId")} placeholder="Paste rental id" />
            </FormField>
            <FormField label="Amount" error={errors.amount?.message}>
              <input type="number" step="0.01" {...register("amount")} />
            </FormField>
            <FormField label="Method" error={errors.method?.message}>
              <input {...register("method")} placeholder="CARD / UPI / CASH" />
            </FormField>

            {createMutation.error ? <span className="error">{createMutation.error.message}</span> : null}

            <button className="primary" type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Saving payment..." : "Create Payment"}
            </button>
          </form>
        </section>
      ) : null}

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
