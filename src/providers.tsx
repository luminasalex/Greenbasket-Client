import "./globals.css";

import { authClient } from "@/lib/auth";

/**
 * Root provider for the GreenBasket client.
 *
 * Wraps the application with the Better Auth client instance
 * so that session-based hooks (useAuth, useSession) can
 * resolve sessions consistently across the tree.
 *
 * No additional providers are needed at this level:
 * - Cart state: managed by Zustand
 * - Server state: managed by TanStack Query
 * - Toasts: handled by individual components as needed
 */
export function Providers({ children }: { children: React.ReactNode }) {
  // authClient is initialized once at module level in src/lib/auth.ts
  // and is available via the @/lib/auth alias.
  // No runtime provider wrapper is required beyond this.

  return <>{children}</>;
}
