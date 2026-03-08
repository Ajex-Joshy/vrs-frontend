import { apiFetch } from "@/lib/api-client";
import { setAccessToken } from "@/features/auth/auth-storage";
import type { SessionUser } from "@/lib/types";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
  password: string;
}

export const login = async (input: LoginInput): Promise<void> => {
  const data = await apiFetch<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  }, false);

  setAccessToken(data.accessToken);
};

export const register = async (input: RegisterInput): Promise<void> => {
  await apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  }, false);
};

export const fetchMe = () => apiFetch<SessionUser>("/auth/me");
