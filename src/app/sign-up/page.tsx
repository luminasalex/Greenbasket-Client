"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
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
      <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <p role="status">Checking your session...</p>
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
    <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <BrandLogo className="mb-6" imageClassName="h-20 w-auto object-contain" />
        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Create account
        </h1>
        <p className="text-gray-600 mb-6">Join GreenBasket today</p>

        {success && (
          <div className="mb-4 p-3 rounded bg-green-50 text-green-700 text-sm border border-green-100">
            {success}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full name
            </label>
            <input
              type="text"
              name="name"
              autoComplete="name"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none disabled:opacity-60"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email address
            </label>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none disabled:opacity-60"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              disabled={loading}
            />
          </div>

          <div>
            <label
              htmlFor="avatar-image-url"
              className="block text-sm font-medium text-gray-700 mb-1"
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
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none disabled:opacity-60"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              disabled={loading}
            />
            {isHttpImageUrl(form.image) && (
              <Image
                src={form.image}
                alt="Avatar preview"
                width={64}
                height={64}
                unoptimized
                className="mt-2 h-16 w-16 rounded-full object-cover"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none disabled:opacity-60"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              name="role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as PublicRole })
              }
              disabled={loading}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none disabled:opacity-60"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role === "customer" ? "Customer" : "Store Manager"}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              Admin accounts cannot be created through public registration.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <a
            href="/sign-in"
            className="font-medium text-green-600 hover:text-green-500"
          >
            Sign in
          </a>
        </p>
      </div>
    </main>
  );
}
