import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryOptions } from "@tanstack/react-query";
import { fetchMe, login, register, type LoginInput, type RegisterInput } from "@/features/auth/auth-api";
import { ApiError } from "@/lib/api-client";
import { clearAccessToken, getAccessToken } from "@/features/auth/auth-storage";

export const sessionQueryOptions = () =>
  queryOptions({
    queryKey: ["session"],
    queryFn: async () => {
      if (!getAccessToken()) {
        return null;
      }

      try {
        return await fetchMe();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearAccessToken();
          return null;
        }
        // Avoid crashing route loaders on temporary/proxy/backend failures.
        return null;
      }
    },
  });

export const useSession = () => useQuery(sessionQueryOptions());

export const useLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["session"] });
    },
  });
};

export const useRegister = () => {
  return useMutation({
    mutationFn: (input: RegisterInput) => register(input),
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();

  return () => {
    clearAccessToken();
    void queryClient.setQueryData(["session"], null);
    void queryClient.invalidateQueries({ queryKey: ["session"] });
  };
};
