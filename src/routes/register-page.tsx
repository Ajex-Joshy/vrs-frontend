import { Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { FormField } from "@/components/ui/form-field";
import { useRegister } from "@/features/auth/auth-query";

const registerSchema = z.object({
  firstName: z.string().min(3, "Min 3 characters"),
  lastName: z.string().min(3, "Min 3 characters"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(7, "Enter a valid phone number"),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]),
  password: z.string().min(8, "Min 8 characters"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      gender: "OTHER",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerMutation.mutateAsync(values);
    } catch {
      return;
    }

    await navigate({ to: "/login" });
  });

  return (
    <div className="auth-wrap">
      <div className="panel auth-card stack">
        <div className="row" style={{ gap: "0.5rem" }}>
          <UserPlus size={22} />
          <h2 style={{ margin: 0 }}>Create your account</h2>
        </div>

        <form className="grid cols-2" onSubmit={onSubmit}>
          <FormField label="First Name" error={errors.firstName?.message}>
            <input autoComplete="given-name" {...register("firstName")} />
          </FormField>

          <FormField label="Last Name" error={errors.lastName?.message}>
            <input autoComplete="family-name" {...register("lastName")} />
          </FormField>

          <FormField label="Email" error={errors.email?.message}>
            <input type="email" autoComplete="email" {...register("email")} />
          </FormField>

          <FormField label="Phone" error={errors.phone?.message}>
            <input autoComplete="tel" {...register("phone")} />
          </FormField>

          <FormField label="Gender" error={errors.gender?.message}>
            <select {...register("gender")}>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
              <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
            </select>
          </FormField>

          <FormField label="Password" error={errors.password?.message}>
            <input type="password" autoComplete="new-password" {...register("password")} />
          </FormField>

          {registerMutation.error ? (
            <span className="error" style={{ gridColumn: "1 / -1" }}>
              {registerMutation.error.message}
            </span>
          ) : null}

          <button className="primary" type="submit" disabled={registerMutation.isPending} style={{ gridColumn: "1 / -1" }}>
            {registerMutation.isPending ? "Creating account..." : "Register"}
          </button>
        </form>

        <p style={{ margin: 0, color: "#4b6776" }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
