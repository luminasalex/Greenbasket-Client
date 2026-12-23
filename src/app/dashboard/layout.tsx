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
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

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
      { label: "My profile", href: "/account/profile", icon: UserRound },
    ];
  }

  if (access === "admin") {
    return [
      { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
      { label: "My profile", href: "/account/profile", icon: UserRound },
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
      className="flex min-h-screen items-center justify-center bg-background p-6"
      role="status"
    >
      <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-white px-6 py-4 shadow-card">
        <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm font-medium text-muted-foreground">
          Verifying your dashboard...
        </span>
      </div>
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
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <section
        role="alert"
        className="w-full max-w-lg rounded-2xl border border-border/80 bg-white p-7 shadow-card"
      >
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {message}
        </p>
        {showSignIn ? (
          <Link
            href="/sign-in"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-forest-900"
          >
            Sign in <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-forest-900"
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
            className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? "bg-forest-50 font-semibold text-forest-900 ring-1 ring-forest-200/70"
                : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${isActive ? "text-primary" : ""}`}
              aria-hidden="true"
            />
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
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-white lg:flex">
        <div className="border-b border-border/70 px-6 py-5">
          <BrandLogo imageClassName="h-14 w-auto object-contain" />
          <p className="mt-1.5 text-xs font-medium text-muted-foreground">
            {ROLE_LABELS[access]} workspace
          </p>
        </div>
        <div className="flex-1 px-4 py-5">
          <DashboardNavigation access={access} pathname={pathname} />
        </div>
        <div className="border-t border-border/70 p-4">
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open dashboard navigation"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <BrandLogo imageClassName="h-10 w-auto object-contain lg:hidden" />
              <span className="hidden text-sm font-medium text-muted-foreground lg:inline">
                {ROLE_LABELS[access]} workspace
              </span>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground lg:hidden"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Sign out</span>
            </button>
          </header>

          {signOutError && (
            <p
              role="alert"
              className="mx-4 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6 lg:mx-8"
            >
              {signOutError}
            </p>
          )}

          <SheetContent
            side="left"
            className="flex w-72 max-w-[85vw] flex-col p-0 lg:hidden"
          >
            <SheetHeader className="border-b border-border/70 px-5 py-5 pr-14 text-left">
              <SheetTitle>
                <BrandLogo
                  onClick={() => setMobileMenuOpen(false)}
                  imageClassName="h-12 w-auto object-contain"
                />
              </SheetTitle>
              <SheetDescription>
                {ROLE_LABELS[access]} dashboard navigation
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-4 py-5">
              <DashboardNavigation
                access={access}
                pathname={pathname}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>
            <div className="border-t border-border/70 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOut();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </SheetContent>
        </Sheet>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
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
