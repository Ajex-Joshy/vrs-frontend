import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormField } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { createVehicle } from "@/features/vehicles/api";

const vehicleSchema = z.object({
  name: z.string().min(2),
  brand: z.string().min(2),
  model: z.string().min(1),
  registrationNumber: z.string().min(3),
  pricePerDay: z.coerce.number().positive(),
});

type VehicleFormValues = z.infer<typeof vehicleSchema>;

export function AdminNewVehiclePage() {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync(values);
    } catch {
      return;
    }

    reset();
  });

  return (
    <section className="panel stack" style={{ maxWidth: "760px" }}>
      <PageHeader title="Admin: Add Vehicle" subtitle="Only ADMIN users can access this screen" />

      <form className="grid cols-2" onSubmit={onSubmit}>
        <FormField label="Name" error={errors.name?.message}>
          <input {...register("name")} />
        </FormField>
        <FormField label="Brand" error={errors.brand?.message}>
          <input {...register("brand")} />
        </FormField>
        <FormField label="Model" error={errors.model?.message}>
          <input {...register("model")} />
        </FormField>
        <FormField label="Registration Number" error={errors.registrationNumber?.message}>
          <input {...register("registrationNumber")} />
        </FormField>
        <FormField label="Price Per Day" error={errors.pricePerDay?.message}>
          <input type="number" step="0.01" {...register("pricePerDay")} />
        </FormField>

        {createMutation.error ? (
          <span className="error" style={{ gridColumn: "1 / -1" }}>
            {createMutation.error.message}
          </span>
        ) : null}

        <button className="primary" type="submit" disabled={createMutation.isPending} style={{ gridColumn: "1 / -1" }}>
          {createMutation.isPending ? "Adding vehicle..." : "Add Vehicle"}
        </button>
      </form>
    </section>
  );
}
