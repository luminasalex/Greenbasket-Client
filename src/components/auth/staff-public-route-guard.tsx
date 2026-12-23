"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  classifyDashboardProfile,
  getDashboardRedirect,
  type DashboardAccess,
} from "@/lib/dashboard-routing";

function isDashboardRoute(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

function destinationForStaff(access: DashboardAccess): string | null {
  if (access === "admin" || access === "store_manager" || access === "pending_approval") {
    return getDashboardRedirect("/dashboard", access);
  }
  return null;
}

export function StaffPublicRouteGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, loading } = useAuth();
  const [checkedUserId, setCheckedUserId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isDashboardRoute(pathname)) {
      return;
    }
    if (loading) return;
    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;
    api
      .get<unknown>("/api/dashboard/me", { cache: "no-store" })
      .then((profile) => {
        if (cancelled) return;
        const access = classifyDashboardProfile(profile);
        const destination = destinationForStaff(access);
        if (destination) {
          router.replace(destination);
          return;
        }
        setCheckedUserId(user?.id ?? null);
      })
      .catch(() => {
        if (!cancelled) setCheckedUserId(user?.id ?? null);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, loading, pathname, router, user?.id]);

  if (
    !isDashboardRoute(pathname) &&
    (loading || (isAuthenticated && checkedUserId !== user?.id))
  ) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-background"
        role="status"
      >
        <LoaderCircle
          className="mr-3 h-5 w-5 animate-spin text-primary"
          aria-hidden="true"
        />
        <span className="text-sm text-muted-foreground">
          Verifying account access...
        </span>
      </main>
    );
  }

  return <>{children}</>;
}
