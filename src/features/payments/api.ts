import { apiFetch } from "@/lib/api-client";
import type { PaginatedResult, Payment } from "@/lib/types";

export interface CreatePaymentInput {
  rentalId: string;
  amount: number;
  method: string;
}

export interface RazorpayCheckoutKey {
  keyId: string;
}

export interface ListPaymentsParams {
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "amount";
  sortOrder?: "asc" | "desc";
}

export const listPayments = (params: ListPaymentsParams = {}) => {
  const query = new URLSearchParams();
  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 20));
  query.set("sortBy", params.sortBy ?? "createdAt");
  query.set("sortOrder", params.sortOrder ?? "desc");

  return apiFetch<PaginatedResult<Payment>>(`/payments?${query.toString()}`);
};

export const createPayment = (input: CreatePaymentInput) =>
  apiFetch<Payment>("/payments", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const getRazorpayCheckoutKey = () =>
  apiFetch<RazorpayCheckoutKey>("/payments/checkout/key");
