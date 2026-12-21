import { authClient } from "@/lib/auth";

/**
 * Hook that exposes the current Better Auth session for client components.
 *
 * It wraps `authClient.useSession()` and returns a small, typed surface so
 * components don't depend on Better Auth internals directly.
 *
 * Returns:
 * - `session` — the active session (`user` + session token), or `null`
 * - `user` — the authenticated user, or `null` when unauthenticated
 * - `loading` — `true` while the session is being resolved
 * - `isAuthenticated` — `true` once the session is known and a user exists
 * - `error` — any session-resolution error, or `null`
 *
 * @see implementation-plan.md §8.7 (useSession hook)
 */
export function useAuth() {
  const { data: session, isPending: loading, error } = authClient.useSession();

  return {
    session,
    user: session?.user ?? null,
    loading,
    isAuthenticated: !loading && !!session,
    error,
  };
}

export type UseAuth = ReturnType<typeof useAuth>;
