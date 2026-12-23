"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { z } from "zod";
import { authClient } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function SignInPage() {
  const router = useRouter();
  const { isAuthenticated, loading: sessionLoading } = useAuth();
  const [form, setForm] = useState<{ email: string; password: string }>({
    email: "",
    password: "",
  });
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

    const parsed = signInSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(" "));
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (result.error) {
        setError(
          result.error.message || "Failed to sign in. Please try again.",
        );
        return;
      }

      setSuccess("Signed in successfully. Redirecting...");
      const callbackUrl = new URLSearchParams(window.location.search).get(
        "callbackUrl",
      );
      const callbackTarget = callbackUrl
        ? new URL(callbackUrl, window.location.origin)
        : null;
      const redirectTo =
        callbackTarget?.origin === window.location.origin
          ? `${callbackTarget.pathname}${callbackTarget.search}${callbackTarget.hash}`
          : "/dashboard";
      await new Promise((resolve) => setTimeout(resolve, 800));
      router.replace(redirectTo);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const callbackUrl = new URLSearchParams(window.location.search).get(
        "callbackUrl",
      );
      const callbackTarget = callbackUrl
        ? new URL(callbackUrl, window.location.origin)
        : null;
      const redirectTo =
        callbackTarget?.origin === window.location.origin
          ? `${window.location.origin}${callbackTarget.pathname}${callbackTarget.search}${callbackTarget.hash}`
          : `${window.location.origin}/dashboard`;
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: redirectTo,
      });
      if (result.error) {
        setError(result.error.message || "Google sign-in failed. Please try again.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google sign-in failed. Please try again.",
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
            Sign in
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
            Welcome back to GreenBasket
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
              htmlFor="sign-in-email"
              className="block text-sm font-medium text-foreground"
            >
              Email address
            </label>
            <input
              id="sign-in-email"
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
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="sign-in-password"
                className="block text-sm font-medium text-foreground"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary transition-colors hover:text-forest-900 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="sign-in-password"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="gb-field disabled:cursor-not-allowed disabled:opacity-60"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-forest-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>Or</span>
          <span className="h-px flex-1 bg-border" />
        </div>
        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-foreground shadow-sm transition-colors hover:border-forest-200 hover:bg-forest-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Connecting to Google..." : "Continue with Google"}
        </button>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-semibold text-primary transition-colors hover:text-forest-900 hover:underline"
          >
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
