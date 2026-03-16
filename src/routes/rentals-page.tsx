import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { FormField } from "@/components/ui/form-field";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { cancelRental, listRentals, returnRental } from "@/features/rentals/api";
import { listVehicles } from "@/features/vehicles/api";
import { useSession } from "@/features/auth/auth-query";
import { getEnumParam, getNumberParam, readSearchParams, replaceSearchParams } from "@/lib/url-search";

export function RentalsPage() {
  const initialSearchParams = readSearchParams();
  const queryClient = useQueryClient();
  const session = useSession();
  const isAdmin = session.data?.role === "ADMIN";
  const [status, setStatus] = useState<"" | "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED">(() =>
    getEnumParam(initialSearchParams, "status", ["", "PENDING", "ACTIVE", "COMPLETED", "CANCELLED"] as const, ""),
  );
  const [sortBy, setSortBy] = useState<"startDate" | "endDate" | "createdAt">(() =>
    getEnumParam(initialSearchParams, "sortBy", ["startDate", "endDate", "createdAt"] as const, "createdAt"),
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(() =>
    getEnumParam(initialSearchParams, "sortOrder", ["asc", "desc"] as const, "desc"),
  );
  const [page, setPage] = useState(() => getNumberParam(initialSearchParams, "page", 1));
  const [limit, setLimit] = useState(() => getNumberParam(initialSearchParams, "limit", 20));

  const rentalsQuery = useQuery({
    queryKey: ["rentals", { status, sortBy, sortOrder, page, limit }],
    queryFn: () =>
      listRentals({
        page,
        limit,
        status: status ? [status] : undefined,
        sortBy,
        sortOrder,
      }),
  });
  const vehiclesQuery = useQuery({
    queryKey: ["vehicles", "rental-lookup"],
    queryFn: () =>
      listVehicles({
        page: 1,
        limit: 200,
        sortBy: "name",
        sortOrder: "asc",
      }),
  });

  const vehicleNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const vehicle of vehiclesQuery.data?.data ?? []) {
      map.set(vehicle.id, `${vehicle.name} (${vehicle.brand} ${vehicle.model})`);
    }
    return map;
  }, [vehiclesQuery.data]);

  const cancelMutation = useMutation({
    mutationFn: cancelRental,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["rentals"] });
    },
  });

  const returnMutation = useMutation({
    mutationFn: returnRental,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["rentals"] });
    },
  });

  const onLimitChange = (nextLimit: number) => {
    setLimit(nextLimit);
    setPage(1);
  };

  useEffect(() => {
    replaceSearchParams({
      status: status || undefined,
      sortBy,
      sortOrder,
      page,
      limit,
    });
  }, [limit, page, sortBy, sortOrder, status]);

  return (
    <div className="panel stack">
      <PageHeader
        title={isAdmin ? "Manage Rentals" : "My Rentals"}
        subtitle={isAdmin ? "View and manage all rentals" : "Track and manage your rental history"}
      />

      <section className="grid cols-2">
        <FormField label="Status">
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as typeof status);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </FormField>
        <div className="row" style={{ alignItems: "end", gap: "0.6rem" }}>
          <FormField label="Sort By">
            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value as typeof sortBy);
                setPage(1);
              }}
            >
              <option value="createdAt">createdAt</option>
              <option value="startDate">startDate</option>
              <option value="endDate">endDate</option>
            </select>
          </FormField>
          <FormField label="Order">
            <select
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value as typeof sortOrder);
                setPage(1);
              }}
            >
              <option value="desc">desc</option>
              <option value="asc">asc</option>
            </select>
          </FormField>
        </div>
      </section>

      {rentalsQuery.error ? <span className="error">{rentalsQuery.error.message}</span> : null}
      {vehiclesQuery.error ? (
        <span className="error">
          Unable to load vehicle lookup data. Showing rental IDs only.
        </span>
      ) : null}

      {rentalsQuery.data ? (
        <table>
          <thead>
            <tr>
              <th>Rental ID</th>
              {isAdmin ? <th>User</th> : null}
              <th>Vehicle</th>
              <th>Status</th>
              <th>Start</th>
              <th>End</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rentalsQuery.data.data.map((rental) => (
              <tr key={rental.id}>
                <td>{rental.id.slice(0, 8)}...</td>
                {isAdmin ? <td>{rental.userId.slice(0, 8)}...</td> : null}
                <td>{vehicleNameById.get(rental.vehicleId) ?? `${rental.vehicleId.slice(0, 8)}...`}</td>
                <td>{rental.status}</td>
                <td>{new Date(rental.startDate).toLocaleDateString()}</td>
                <td>{new Date(rental.endDate).toLocaleDateString()}</td>
                <td>
                  <div className="row">
                    <button
                      type="button"
                      className="secondary"
                      disabled={rental.status === "COMPLETED" || rental.status === "CANCELLED"}
                      onClick={async () => {
                        try {
                          await cancelMutation.mutateAsync(rental.id);
                        } catch {
                          return;
                        }
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="primary"
                      disabled={rental.status !== "ACTIVE"}
                      onClick={async () => {
                        try {
                          await returnMutation.mutateAsync(rental.id);
                        } catch {
                          return;
                        }
                      }}
                    >
                      Return
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {rentalsQuery.data ? (
        <PaginationControls
          page={page}
          limit={limit}
          total={rentalsQuery.data.total}
          onPageChange={setPage}
          onLimitChange={onLimitChange}
          isLoading={rentalsQuery.isFetching}
        />
      ) : null}

      {cancelMutation.error ? <span className="error">{cancelMutation.error.message}</span> : null}
      {returnMutation.error ? <span className="error">{returnMutation.error.message}</span> : null}
    </div>
  );
}
