export type DashboardAccess =
  | "customer"
  | "admin"
  | "store_manager"
  | "pending_approval"
  | "inactive"
  | "invalid";

const DASHBOARD_PATHS: Record<
  "customer" | "admin" | "store_manager" | "pending_approval",
  string
> = {
  customer: "/dashboard/customer",
  admin: "/dashboard/admin",
  store_manager: "/dashboard/store",
  pending_approval: "/dashboard/pending-approval",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function classifyDashboardProfile(profile: unknown): DashboardAccess {
  if (
    !isRecord(profile) ||
    typeof profile.id !== "string" ||
    profile.id.trim().length === 0 ||
    typeof profile.role !== "string" ||
    typeof profile.isActive !== "boolean" ||
    typeof profile.isApproved !== "boolean"
  ) {
    return "invalid";
  }

  if (!profile.isActive) {
    return "inactive";
  }

  switch (profile.role) {
    case "customer":
    case "admin":
      return profile.role;
    case "store_manager":
      return profile.isApproved ? "store_manager" : "pending_approval";
    default:
      return "invalid";
  }
}

export function getDashboardRedirect(
  pathname: string,
  access: DashboardAccess,
): string | null {
  if (access === "invalid" || access === "inactive") {
    return null;
  }

  const destination = DASHBOARD_PATHS[access];
  if (pathname === "/dashboard") {
    return destination;
  }

  if (access === "pending_approval") {
    return pathname === destination ? null : destination;
  }

  if (pathname === DASHBOARD_PATHS.pending_approval) {
    return destination;
  }

  if (pathname === "/dashboard/products") {
    return access === "admin" || access === "store_manager"
      ? null
      : destination;
  }

  return pathname === destination || pathname.startsWith(`${destination}/`)
    ? null
    : destination;
}
