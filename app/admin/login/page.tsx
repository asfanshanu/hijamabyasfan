"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { getErrorMessage } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const isDemoMode = !hasSupabaseConfig || (process.env.NEXT_PUBLIC_SUPABASE_URL || "").includes("placeholder");

// Outside the component: the lint rule forbids writing document.cookie inside one.
function setDemoAdminSession() {
  document.cookie = "demo_admin_session=true; path=/";
}

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink outline-none transition focus:border-ink";

function LoginForm() {
  const router = useRouter();
  const unauthorized = useSearchParams().get("error") === "unauthorized";
  const [errorMsg, setErrorMsg] = useState<string | null>(
    unauthorized ? "This account doesn't have admin access." : null,
  );
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (isDemoMode) {
        setDemoAdminSession();
      } else {
        const { error } = await createClient().auth.signInWithPassword(data);
        if (error) {
          setErrorMsg(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
          return;
        }
      }
      router.push("/admin");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-10 space-y-5" noValidate>
      {isDemoMode && (
        <p className="rounded-xl bg-sand px-4 py-3 text-sm text-body">
          Demo mode: no database is connected, so any email and password will sign you in.
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="rounded-xl bg-[#F3E1D7] px-4 py-3 text-sm font-medium text-[#8A3F24]">
          {errorMsg}
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-ink">Email</label>
        <input id="email" type="email" autoComplete="email" className={field} {...register("email")} />
        {errors.email && <p className="text-sm text-clay">{errors.email.message}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-ink">Password</label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className={`${field} pr-12`}
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-quiet hover:text-ink"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && <p className="text-sm text-clay">{errors.password.message}</p>}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="h-12 w-full rounded-full bg-ink text-[15px] font-medium text-ivory transition hover:bg-clay disabled:opacity-60"
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export default function AdminLogin() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-6 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-serif text-2xl text-ink">
          Hijama by Shanu
        </Link>
        <h1 className="mt-10 font-serif text-4xl text-ink">Sign in</h1>
        <p className="mt-2 text-[15px] text-quiet">Manage appointments, time slots and site details.</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
