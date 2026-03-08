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

export const listPayments = () => apiFetch<PaginatedResult<Payment>>("/payments?limit=20&page=1");

export const createPayment = (input: CreatePaymentInput) =>
  apiFetch<Payment>("/payments", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const getRazorpayCheckoutKey = () =>
  apiFetch<RazorpayCheckoutKey>("/payments/checkout/key");
