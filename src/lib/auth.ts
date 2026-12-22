import { createAuthClient } from "better-auth/react";

/**
 * Better Auth client for the browser.
 *
 * Talks to the backend `/api/auth/*` handler mounted by the Express server
 * (`src/auth/better-auth.ts` at `BETTER_AUTH_URL`).
 *
 * Configuration:
 * - `baseURL` — the public backend auth URL (`NEXT_PUBLIC_BETTER_AUTH_URL`).
 * - `credentials: 'include'` — session cookies are sent with every request so
 *   the backend can verify the session via `auth.api.getSession({ headers })`.
 *
 * Only `NEXT_PUBLIC_*` variables are readable here by design; secrets never
 * leak to the client bundle.
 *
 * @see implementation-plan.md §7.1 (Better Auth integration) and §8.7 (client auth)
 */
export const authClient = createAuthClient({
  baseURL:
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ??
    (process.env.NODE_ENV === "development"
      ? "http://localhost:4000/api/auth"
      : undefined),
  fetchOptions: {
    credentials: "include",
  },
});

export type AuthClient = typeof authClient;
