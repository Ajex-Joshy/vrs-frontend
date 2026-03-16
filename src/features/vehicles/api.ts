import { apiFetch } from "@/lib/api-client";
import type { PaginatedResult, Vehicle } from "@/lib/types";

export interface CreateVehicleInput {
  name: string;
  brand: string;
  model: string;
  registrationNumber: string;
  pricePerDay: number;
}

export interface UpdateVehicleInput {
  name?: string;
  brand?: string;
  model?: string;
  pricePerDay?: number;
}

export interface ListVehiclesParams {
  page?: number;
  limit?: number;
  search?: string;
  brand?: string;
  status?: Array<"AVAILABLE" | "RENTED" | "MAINTENANCE">;
  sortBy?: "name" | "brand" | "pricePerDay";
  sortOrder?: "asc" | "desc";
}

export const listVehicles = (params: ListVehiclesParams = {}) => {
  const query = new URLSearchParams();
  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 20));
  query.set("sortBy", params.sortBy ?? "name");
  query.set("sortOrder", params.sortOrder ?? "asc");

  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.brand?.trim()) query.set("brand", params.brand.trim());
  if (params.status?.length) query.set("status", params.status.join(","));

  return apiFetch<PaginatedResult<Vehicle>>(`/vehicles?${query.toString()}`);
};

export const createVehicle = (input: CreateVehicleInput) =>
  apiFetch<Vehicle>("/vehicles", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateVehicle = (vehicleId: string, input: UpdateVehicleInput) =>
  apiFetch<Vehicle>(`/vehicles/${vehicleId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const deleteVehicle = (vehicleId: string) =>
  apiFetch<{ deleted: boolean }>(`/vehicles/${vehicleId}`, {
    method: "DELETE",
  });
