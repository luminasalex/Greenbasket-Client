"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { z } from "zod";
import { BrandLogo } from "@/components/ui/brand-logo";
import { authClient } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { isAuthenticated, loading: sessionLoading } = useAuth();
  const [email, setEmail] = useState("");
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

    const parsed = forgotPasswordSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(" "));
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.requestPasswordReset(parsed.data);
      if (result.error) {
        setError(
          result.error.message ||
            "Failed to send reset email. Please try again.",
        );
        return;
      }

      setSuccess(
        "If an account exists for this email, a password reset link has been sent.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to send reset email. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-forest-50/70 via-background to-background px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-card sm:p-8">
        <div className="mb-6 flex flex-col items-start">
          <BrandLogo className="mb-5" imageClassName="h-16 w-auto object-contain" priority />
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">
            Forgot password
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Enter your email to reset your password
          </p>
        </div>

        {success && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-900"
          >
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
              htmlFor="forgot-password-email"
              className="block text-sm font-medium text-foreground"
            >
              Email address
            </label>
            <input
              id="forgot-password-email"
              type="email"
              autoComplete="email"
              required
              className="gb-field disabled:cursor-not-allowed disabled:opacity-60"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-forest-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? "Sending..." : "Send reset link"}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Remember your password?{" "}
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
