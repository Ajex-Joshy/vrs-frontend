import { apiFetch } from "@/lib/api-client";
import type { PaginatedResult, Rental } from "@/lib/types";

export interface CreateRentalInput {
  userId: string;
  vehicleId: string;
  startDate: string;
  endDate: string;
}

export interface ListRentalsParams {
  page?: number;
  limit?: number;
  status?: Array<"PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED">;
  sortBy?: "startDate" | "endDate" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export const listRentals = (params: ListRentalsParams = {}) => {
  const query = new URLSearchParams();
  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 20));
  query.set("sortBy", params.sortBy ?? "createdAt");
  query.set("sortOrder", params.sortOrder ?? "desc");
  if (params.status?.length) query.set("status", params.status.join(","));

  return apiFetch<PaginatedResult<Rental>>(`/rentals?${query.toString()}`);
};

export const createRental = (input: CreateRentalInput) =>
  apiFetch<Rental>("/rentals", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const cancelRental = (rentalId: string) =>
  apiFetch<Rental>(`/rentals/${rentalId}/cancel`, {
    method: "POST",
  });

export const returnRental = (rentalId: string) =>
  apiFetch<Rental>(`/rentals/${rentalId}/return`, {
    method: "POST",
    body: JSON.stringify({ returnDate: new Date().toISOString() }),
  });
