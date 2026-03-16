import { Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck } from "lucide-react";
import { FormField } from "@/components/ui/form-field";
import { useLogin } from "@/features/auth/auth-query";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await loginMutation.mutateAsync(values);
    } catch {
      return;
    }

    await navigate({ to: "/app" });
  });

  return (
    <div className="auth-wrap">
      <div className="panel auth-card stack">
        <div className="row" style={{ gap: "0.5rem" }}>
          <ShieldCheck size={22} />
          <h2 style={{ margin: 0 }}>Sign in to Vehicle Rental</h2>
        </div>

        <form className="stack" onSubmit={onSubmit}>
          <FormField label="Email" error={errors.email?.message}>
            <input type="email" autoComplete="email" placeholder="you@company.com" {...register("email")} />
          </FormField>

          <FormField label="Password" error={errors.password?.message}>
            <input type="password" autoComplete="current-password" placeholder="••••••••" {...register("password")} />
          </FormField>

          {loginMutation.error ? <span className="error">{loginMutation.error.message}</span> : null}

          <button className="primary" type="submit" disabled={loginMutation.isPending}>
            {loginMutation.isPending ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p style={{ margin: 0, color: "#4b6776" }}>
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
