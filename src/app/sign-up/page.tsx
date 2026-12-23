"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { z } from "zod";
import { authClient } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { isHttpImageUrl } from "@/lib/image-url";

type PublicRole = "customer" | "store_manager";

const signUpSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  image: z
    .string()
    .trim()
    .min(1, "Avatar image URL is required")
    .refine(isHttpImageUrl, "Avatar URL must be a valid HTTP or HTTPS URL"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  role: z.enum(["customer", "store_manager"] as const),
});

const ROLES: PublicRole[] = ["customer", "store_manager"];

export default function SignUpPage() {
  const router = useRouter();
  const { isAuthenticated, loading: sessionLoading } = useAuth();
  const [form, setForm] = useState<{
    name: string;
    email: string;
    image: string;
    password: string;
    role: PublicRole;
  }>({ name: "", email: "", image: "", password: "", role: "customer" });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sessionLoading && isAuthenticated && !success) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, router, sessionLoading, success]);

  if (sessionLoading || (isAuthenticated && !success)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-4">
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-card px-5 py-3.5 text-sm font-medium text-muted-foreground shadow-card"
        >
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          <span>Checking your session...</span>
        </div>
      </main>
    );
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = signUpSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(" "));
      return;
    }

    setLoading(true);
    try {
      // The backend independently enforces the public role allowlist.
      type SignUpInput = Parameters<typeof authClient.signUp.email>[0] & {
        role?: PublicRole;
      };
      const result = await authClient.signUp.email(parsed.data as SignUpInput);
      if (result.error) {
        setError(
          result.error.message || "Failed to create account. Please try again.",
        );
        return;
      }

      setSuccess("Account created successfully. Redirecting...");
      await new Promise((resolve) => setTimeout(resolve, 800));
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create account. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-forest-50/70 via-background to-background px-3 py-6 sm:px-4 sm:py-10">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-5 shadow-card sm:p-8">
        <div className="mb-5 flex flex-col items-start sm:mb-6">
          <BrandLogo className="mb-4 sm:mb-5" imageClassName="h-12 w-auto object-contain sm:h-16" priority />
          <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
            Create account
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
            Join GreenBasket today
          </p>
        </div>

        {success && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="sign-up-name"
              className="block text-sm font-medium text-foreground"
            >
              Full name
            </label>
            <input
              id="sign-up-name"
              type="text"
              name="name"
              autoComplete="name"
              required
              className="gb-field disabled:cursor-not-allowed disabled:opacity-60"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sign-up-email"
              className="block text-sm font-medium text-foreground"
            >
              Email address
            </label>
            <input
              id="sign-up-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              className="gb-field disabled:cursor-not-allowed disabled:opacity-60"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="avatar-image-url"
              className="block text-sm font-medium text-foreground"
            >
              Avatar image URL
            </label>
            <input
              id="avatar-image-url"
              type="url"
              name="image"
              autoComplete="url"
              placeholder="https://example.com/avatar.jpg"
              required
              className="gb-field disabled:cursor-not-allowed disabled:opacity-60"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              disabled={loading}
            />
            {isHttpImageUrl(form.image) && (
              <div className="flex items-center gap-3 pt-1">
                <Image
                  src={form.image}
                  alt="Avatar preview"
                  width={56}
                  height={56}
                  unoptimized
                  className="h-14 w-14 rounded-full border border-border object-cover ring-2 ring-forest-100"
                />
                <span className="text-xs text-muted-foreground">
                  Avatar preview
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sign-up-password"
              className="block text-sm font-medium text-foreground"
            >
              Password
            </label>
            <input
              id="sign-up-password"
              type="password"
              name="password"
              autoComplete="new-password"
              required
              className="gb-field disabled:cursor-not-allowed disabled:opacity-60"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sign-up-role"
              className="block text-sm font-medium text-foreground"
            >
              Role
            </label>
            <select
              id="sign-up-role"
              name="role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as PublicRole })
              }
              disabled={loading}
              className="gb-select disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role === "customer" ? "Customer" : "Store Manager"}
                </option>
              ))}
            </select>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Admin accounts cannot be created through public registration.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-forest-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? "Creating account..." : "Sign up"}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-semibold text-primary transition-colors hover:text-forest-900 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
