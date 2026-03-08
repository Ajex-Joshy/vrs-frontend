import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CarFront } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useNavigate } from "@tanstack/react-router";
import { FormField } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { createPayment, getRazorpayCheckoutKey } from "@/features/payments/api";
import { useSession } from "@/features/auth/auth-query";
import { createRental } from "@/features/rentals/api";
import { listVehicles, updateVehicle } from "@/features/vehicles/api";
import { openRazorpayCheckout } from "@/lib/razorpay";
import type { Vehicle } from "@/lib/types";

const bookingSchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

const editVehicleSchema = z.object({
  name: z.string().trim().min(2, "Min 2 characters"),
  brand: z.string().trim().min(2, "Min 2 characters"),
  model: z.string().trim().min(1, "Model is required"),
  pricePerDay: z.coerce.number().positive("Price must be greater than zero"),
});

type EditVehicleFormValues = z.infer<typeof editVehicleSchema>;

export function VehiclesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const session = useSession();
  const isUser = session.data?.role === "USER";
  const isAdmin = session.data?.role === "ADMIN";
  const isGuest = !session.data;

  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [status, setStatus] = useState<"" | "AVAILABLE" | "RENTED" | "MAINTENANCE">("");
  const [sortBy, setSortBy] = useState<"name" | "brand" | "pricePerDay">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const bookingFormRef = useRef<HTMLElement | null>(null);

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

  const updateVehicleMutation = useMutation({
    mutationFn: ({ vehicleId, input }: { vehicleId: string; input: EditVehicleFormValues }) =>
      updateVehicle(vehicleId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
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

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    formState: { errors: editErrors },
    reset: resetEditForm,
  } = useForm<EditVehicleFormValues>({
    resolver: zodResolver(editVehicleSchema),
  });

  const brands = useMemo(() => {
    const values = query.data?.data.map((vehicle) => vehicle.brand) ?? [];
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const selectedVehicle = useMemo(
    () => query.data?.data.find((vehicle) => vehicle.id === selectedVehicleId) ?? null,
    [query.data, selectedVehicleId],
  );

  useEffect(() => {
    if (selectedVehicleId && bookingFormRef.current) {
      bookingFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedVehicleId]);

  const onBook = handleSubmit(async (values) => {
    if (!session.data) {
      setBookingError("Please sign in to book a vehicle.");
      return;
    }
    if (!selectedVehicleId) return;
    setBookingError(null);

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

  const onStartEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    resetEditForm({
      name: vehicle.name,
      brand: vehicle.brand,
      model: vehicle.model,
      pricePerDay: vehicle.pricePerDay,
    });
  };

  const onEditVehicle = handleSubmitEdit(async (values) => {
    if (!editingVehicle) return;

    await updateVehicleMutation.mutateAsync({
      vehicleId: editingVehicle.id,
      input: values,
    });

    setEditingVehicle(null);
  });

  return (
    <div className="panel stack">
      <PageHeader
        title="Vehicles"
        subtitle={isUser || isGuest ? "Browse and book available vehicles" : "Fleet inventory and availability"}
        action={
          <div className="row">
            <span className="tag">
              <CarFront size={12} /> {query.data?.total ?? 0} total
            </span>
            {isGuest ? (
              <>
                <button type="button" className="secondary" onClick={() => void navigate({ to: "/login" })}>
                  Login
                </button>
                <button type="button" className="primary" onClick={() => void navigate({ to: "/register" })}>
                  Register
                </button>
              </>
            ) : null}
          </div>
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
              {isUser || isAdmin || isGuest ? <th>Action</th> : null}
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
                ) : isAdmin ? (
                  <td>
                    <button type="button" className="secondary" onClick={() => onStartEdit(vehicle)}>
                      Edit
                    </button>
                  </td>
                ) : isGuest ? (
                  <td>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => void navigate({ to: "/login", search: { redirect: "/vehicles" } })}
                    >
                      Login to Book
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {isUser && selectedVehicleId ? (
        <section
          ref={bookingFormRef}
          className="panel stack"
          style={{ background: "#f6fcff", borderColor: "#cce0ee" }}
        >
          <PageHeader
            title="Book Vehicle"
            subtitle={
              selectedVehicle
                ? `${selectedVehicle.name} (${selectedVehicle.brand} ${selectedVehicle.model})`
                : `Vehicle ID: ${selectedVehicleId}`
            }
          />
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

      {isAdmin && editingVehicle ? (
        <section className="panel stack" style={{ background: "#f6fcff", borderColor: "#cce0ee" }}>
          <PageHeader title="Edit Vehicle" subtitle={`Vehicle ID: ${editingVehicle.id}`} />
          <form className="grid cols-2" onSubmit={onEditVehicle}>
            <FormField label="Name" error={editErrors.name?.message}>
              <input {...registerEdit("name")} />
            </FormField>
            <FormField label="Brand" error={editErrors.brand?.message}>
              <input {...registerEdit("brand")} />
            </FormField>
            <FormField label="Model" error={editErrors.model?.message}>
              <input {...registerEdit("model")} />
            </FormField>
            <FormField label="Price Per Day" error={editErrors.pricePerDay?.message}>
              <input type="number" step="0.01" {...registerEdit("pricePerDay")} />
            </FormField>

            {updateVehicleMutation.error ? (
              <span className="error" style={{ gridColumn: "1 / -1" }}>
                {updateVehicleMutation.error.message}
              </span>
            ) : null}

            <div className="row" style={{ gridColumn: "1 / -1", justifyContent: "flex-end" }}>
              <button type="button" className="secondary" onClick={() => setEditingVehicle(null)}>
                Cancel
              </button>
              <button className="primary" type="submit" disabled={updateVehicleMutation.isPending}>
                {updateVehicleMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
