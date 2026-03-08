import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CarFront } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormField } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { createPayment, getRazorpayCheckoutKey } from "@/features/payments/api";
import { useSession } from "@/features/auth/auth-query";
import { createRental } from "@/features/rentals/api";
import { listVehicles } from "@/features/vehicles/api";
import { openRazorpayCheckout } from "@/lib/razorpay";

const bookingSchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

export function VehiclesPage() {
  const queryClient = useQueryClient();
  const session = useSession();
  const isUser = session.data?.role === "USER";

  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [status, setStatus] = useState<"" | "AVAILABLE" | "RENTED" | "MAINTENANCE">("");
  const [sortBy, setSortBy] = useState<"name" | "brand" | "pricePerDay">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["vehicles", { search, brand, status, sortBy, sortOrder }],
    queryFn: () =>
      listVehicles({
        page: 1,
        limit: 20,
        search: search || undefined,
        brand: brand || undefined,
        status: status ? [status] : undefined,
        sortBy,
        sortOrder,
      }),
  });

  const bookingMutation = useMutation({
    mutationFn: createRental,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["vehicles"] }),
        queryClient.invalidateQueries({ queryKey: ["rentals"] }),
      ]);
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      startDate: "",
      endDate: "",
    },
  });

  const brands = useMemo(() => {
    const values = query.data?.data.map((vehicle) => vehicle.brand) ?? [];
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const onBook = handleSubmit(async (values) => {
    if (!session.data || !selectedVehicleId) return;
    setBookingError(null);

    const selectedVehicle = query.data?.data.find((vehicle) => vehicle.id === selectedVehicleId);
    if (!selectedVehicle) {
      setBookingError("Selected vehicle not found. Please refresh and try again.");
      return;
    }

    const start = new Date(values.startDate);
    const end = new Date(values.endDate);
    const rentalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const bookingAmount = Number((rentalDays * selectedVehicle.pricePerDay).toFixed(2));

    const rental = await bookingMutation.mutateAsync({
      userId: session.data.userId,
      vehicleId: selectedVehicleId,
      startDate: values.startDate,
      endDate: values.endDate,
    });

    const { keyId } = await getRazorpayCheckoutKey();

    if (!keyId) {
      setBookingError("Razorpay key is not configured on backend.");
      return;
    }

    await openRazorpayCheckout({
      key: keyId,
      amount: Math.round(bookingAmount * 100),
      currency: "INR",
      name: "Vehicle Rental System",
      description: `Rental payment (${rentalDays} day${rentalDays > 1 ? "s" : ""})`,
      prefill: { email: session.data.email },
      notes: {
        rentalId: rental.id,
        vehicleId: selectedVehicleId,
      },
      handler: async () => {
        await createPayment({
          rentalId: rental.id,
          amount: bookingAmount,
          method: "RAZORPAY",
        });

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["payments"] }),
          queryClient.invalidateQueries({ queryKey: ["rentals"] }),
        ]);
      },
    });

    reset();
    setSelectedVehicleId(null);
  });

  return (
    <div className="panel stack">
      <PageHeader
        title="Vehicles"
        subtitle={isUser ? "Browse and book available vehicles" : "Fleet inventory and availability"}
        action={
          <span className="tag">
            <CarFront size={12} /> {query.data?.total ?? 0} total
          </span>
        }
      />

      <section className="grid cols-2">
        <FormField label="Search (name/model/registration)">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search vehicles..."
          />
        </FormField>
        <FormField label="Brand">
          <select value={brand} onChange={(event) => setBrand(event.target.value)}>
            <option value="">All brands</option>
            {brands.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Status">
          <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="">All statuses</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="RENTED">RENTED</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>
        </FormField>
        <div className="row" style={{ gap: "0.6rem", alignItems: "end" }}>
          <FormField label="Sort By">
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)}>
              <option value="name">name</option>
              <option value="brand">brand</option>
              <option value="pricePerDay">pricePerDay</option>
            </select>
          </FormField>
          <FormField label="Order">
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}
            >
              <option value="asc">asc</option>
              <option value="desc">desc</option>
            </select>
          </FormField>
        </div>
      </section>

      {query.isLoading ? <p>Loading vehicles...</p> : null}
      {query.error ? <p className="error">{query.error.message}</p> : null}

      {query.data ? (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Brand</th>
              <th>Model</th>
              <th>Status</th>
              <th>Price/Day</th>
              <th>Reg #</th>
              {isUser ? <th>Action</th> : null}
            </tr>
          </thead>
          <tbody>
            {query.data.data.map((vehicle) => (
              <tr key={vehicle.id}>
                <td>{vehicle.name}</td>
                <td>{vehicle.brand}</td>
                <td>{vehicle.model}</td>
                <td>{vehicle.status}</td>
                <td>{vehicle.pricePerDay}</td>
                <td>{vehicle.registrationNumber}</td>
                {isUser ? (
                  <td>
                    <button
                      className="secondary"
                      type="button"
                      disabled={vehicle.status !== "AVAILABLE"}
                      onClick={() => setSelectedVehicleId(vehicle.id)}
                    >
                      {vehicle.status === "AVAILABLE" ? "Book" : "Unavailable"}
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {isUser && selectedVehicleId ? (
        <section className="panel stack" style={{ background: "#f6fcff", borderColor: "#cce0ee" }}>
          <PageHeader title="Book Vehicle" subtitle={`Vehicle ID: ${selectedVehicleId}`} />
          <form className="grid cols-2" onSubmit={onBook}>
            <FormField label="Start Date" error={errors.startDate?.message}>
              <input type="date" {...register("startDate")} />
            </FormField>
            <FormField label="End Date" error={errors.endDate?.message}>
              <input type="date" {...register("endDate")} />
            </FormField>

            {bookingMutation.error ? (
              <span className="error" style={{ gridColumn: "1 / -1" }}>
                {bookingMutation.error.message}
              </span>
            ) : null}
            {bookingError ? (
              <span className="error" style={{ gridColumn: "1 / -1" }}>
                {bookingError}
              </span>
            ) : null}

            <div className="row" style={{ gridColumn: "1 / -1", justifyContent: "flex-end" }}>
              <button type="button" className="secondary" onClick={() => setSelectedVehicleId(null)}>
                Cancel
              </button>
              <button className="primary" type="submit" disabled={bookingMutation.isPending}>
                {bookingMutation.isPending ? "Booking..." : "Confirm Booking"}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
