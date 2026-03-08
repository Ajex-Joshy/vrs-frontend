export type Role = "USER" | "ADMIN";

export interface ApiEnvelope<T> {
  ok: boolean;
  data: T;
  error?: string;
}

export interface SessionUser {
  userId: string;
  email: string;
  role: Role;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  model: string;
  registrationNumber: string;
  status: "AVAILABLE" | "RENTED" | "MAINTENANCE";
  pricePerDay: number;
  createdAt: string;
  updatedAt: string;
}

export interface Rental {
  id: string;
  userId: string;
  vehicleId: string;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  rentalId: string;
  amount: number;
  method: string;
  status: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  createdAt: string;
  updatedAt: string;
}
