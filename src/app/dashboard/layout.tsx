"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  classifyDashboardProfile,
  getDashboardRedirect,
  type DashboardAccess,
} from "@/lib/dashboard-routing";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import { authClient } from "@/lib/auth";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

interface DashboardLink {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const ROLE_LABELS: Record<DashboardAccess, string> = {
  customer: "Customer",
  admin: "Administrator",
  store_manager: "Store manager",
  pending_approval: "Store manager",
  inactive: "Inactive account",
  invalid: "Unverified profile",
};

function linksForAccess(access: DashboardAccess): DashboardLink[] {
  if (access === "customer") {
    return [
      {
        label: "Overview",
        href: "/dashboard/customer",
        icon: LayoutDashboard,
      },
      { label: "My orders", href: "/account/orders", icon: Package },
      { label: "My profile", href: "/account/profile", icon: UserRound },
      { label: "Shop", href: "/shop", icon: ShoppingBag },
    ];
  }

  if (access === "store_manager") {
    return [
      { label: "Overview", href: "/dashboard/store", icon: LayoutDashboard },
      { label: "Products", href: "/dashboard/products", icon: Package },
    ];
  }

  if (access === "admin") {
    return [
      { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    ];
  }

  if (access === "pending_approval") {
    return [
      {
        label: "Approval status",
        href: "/dashboard/pending-approval",
        icon: LayoutDashboard,
      },
    ];
  }

  return [];
}

function DashboardLoading() {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-slate-50 p-6"
      role="status"
    >
      <LoaderCircle className="mr-3 h-5 w-5 animate-spin text-emerald-700" />
      <span className="text-sm text-slate-600">
        Verifying your dashboard...
      </span>
    </main>
  );
}

function DashboardProblem({
  title,
  message,
  showSignIn = false,
}: {
  title: string;
  message: string;
  showSignIn?: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <AlertCircle className="h-6 w-6 text-amber-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
        {showSignIn ? (
          <Link
            href="/sign-in"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Sign in <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Try again
          </button>
        )}
      </section>
    </main>
  );
}

function DashboardNavigation({
  access,
  pathname,
  onNavigate,
}: {
  access: DashboardAccess;
  pathname: string;
  onNavigate?: () => void;
}) {
  const links = linksForAccess(access);

  return (
    <nav aria-label="Dashboard navigation" className="space-y-1">
      {links.map(({ label, href, icon: Icon }) => {
        const isActive =
          pathname === href ||
          (href !== "/dashboard" && pathname.startsWith(`${href}/`));

        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-emerald-50 text-emerald-800"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function DashboardShell({
  access,
  pathname,
  children,
}: DashboardLayoutProps & {
  access: DashboardAccess;
  pathname: string;
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const signOut = async () => {
    setSignOutError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(
          result.error.message || "Unable to sign out. Please try again.",
        );
        return;
      }
      router.replace("/sign-in");
    } catch (error) {
      setSignOutError(
        getApiErrorMessage(error, "Unable to sign out. Please try again."),
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-100 px-6 py-5">
          <Link href="/" className="text-xl font-bold text-emerald-700">
            GreenBasket
          </Link>
          <p className="mt-1 text-xs text-slate-500">
            {ROLE_LABELS[access]} workspace
          </p>
        </div>
        <div className="flex-1 px-4 py-5">
          <DashboardNavigation access={access} pathname={pathname} />
        </div>
        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open dashboard navigation"
              aria-expanded={mobileMenuOpen}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link
              href="/"
              className="text-lg font-bold text-emerald-700 lg:hidden"
            >
              GreenBasket
            </Link>
            <span className="hidden text-sm font-medium text-slate-600 lg:inline">
              {ROLE_LABELS[access]} workspace
            </span>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Sign out</span>
          </button>
        </header>

        {signOutError && (
          <p className="mx-4 mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6 lg:mx-8">
            {signOutError}
          </p>
        )}

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Close dashboard navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-slate-950/40"
            />
            <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
                <div>
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-xl font-bold text-emerald-700"
                  >
                    GreenBasket
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">
                    {ROLE_LABELS[access]} workspace
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close dashboard navigation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md p-2 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 px-4 py-5">
                <DashboardNavigation
                  access={access}
                  pathname={pathname}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </div>
              <div className="border-t border-slate-100 p-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signOut();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </aside>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, error: authError } = useAuth();
  const [access, setAccess] = useState<DashboardAccess | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (authError) return;

    if (!isAuthenticated) {
      const callbackUrl = `${window.location.pathname}${window.location.search}`;
      router.replace(`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    let cancelled = false;

    api
      .get<unknown>("/api/dashboard/me", { cache: "no-store" })
      .then((profile) => {
        if (cancelled) return;
        setAccess(classifyDashboardProfile(profile));
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setProfileError(
          getApiErrorMessage(error, "Unable to verify your dashboard profile."),
        );
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authError, authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (profileLoading || !access) return;
    const destination = getDashboardRedirect(pathname, access);
    if (destination) router.replace(destination);
  }, [access, pathname, profileLoading, router]);

  if (
    authLoading ||
    (profileLoading && !authError) ||
    (!isAuthenticated && !authError)
  ) {
    return <DashboardLoading />;
  }

  if (authError) {
    return (
      <DashboardProblem
        title="Unable to verify your session"
        message={getApiErrorMessage(
          authError,
          "Please try again or sign in again.",
        )}
        showSignIn
      />
    );
  }

  if (profileError) {
    return (
      <DashboardProblem title="Dashboard unavailable" message={profileError} />
    );
  }

  if (access === "inactive") {
    return (
      <DashboardProblem
        title="Account inactive"
        message="This account is inactive and cannot access the dashboard. Contact support if you think this is a mistake."
      />
    );
  }

  if (access === "invalid" || !access) {
    return (
      <DashboardProblem
        title="Profile could not be verified"
        message="We couldn't verify the role and status for this account, so dashboard access is unavailable."
      />
    );
  }

  if (getDashboardRedirect(pathname, access)) {
    return <DashboardLoading />;
  }

  return (
    <DashboardShell access={access} pathname={pathname}>
      {children}
    </DashboardShell>
  );
}
