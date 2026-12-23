"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Boxes,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Image as ImageIcon,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserRound,
  Users,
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
  group?: string;
}

const ROLE_LABELS: Record<DashboardAccess, string> = {
  customer: "Customer",
  admin: "Administrator",
  store_manager: "Store manager",
  pending_approval: "Store manager",
  inactive: "Inactive account",
  invalid: "Unverified profile",
};

function getPageHeading(access: DashboardAccess, pathname: string): string {
  if (pathname.startsWith("/dashboard/products")) return "Product Management";

  if (pathname.startsWith("/dashboard/admin/analytics")) {
    return "Reports & Analytics";
  }
  if (pathname.startsWith("/dashboard/admin/banners")) {
    return "Homepage Banners";
  }
  if (pathname.startsWith("/dashboard/admin/users")) {
    return "Users & Managers";
  }
  if (pathname.startsWith("/dashboard/admin/approvals")) {
    return "Manager Approvals";
  }
  if (pathname.startsWith("/dashboard/admin/transactions")) {
    return "Transaction & Payment";
  }
  if (pathname.startsWith("/dashboard/admin/profile")) {
    return "Admin Profile";
  }
  if (pathname.startsWith("/dashboard/admin")) return "Overview Dashboard";

  if (pathname.startsWith("/dashboard/store/inventory")) {
    return "Inventory Management";
  }
  if (pathname.startsWith("/dashboard/store/analytics")) {
    return "Reports & Analytics";
  }
  if (pathname.startsWith("/dashboard/store/products")) {
    return "Product Management";
  }
  if (pathname.startsWith("/dashboard/store/orders")) {
    return "Order Management";
  }
  if (pathname.startsWith("/dashboard/store/profile")) {
    return "My Profile";
  }
  if (pathname.startsWith("/dashboard/store")) return "Overview Dashboard";

  if (pathname.startsWith("/dashboard/customer")) return "Customer Dashboard";
  if (pathname.startsWith("/dashboard/pending-approval")) {
    return "Approval Pending";
  }
  return `${ROLE_LABELS[access]} Workspace`;
}

function linksForAccess(access: DashboardAccess): DashboardLink[] {
  if (access === "customer") {
    return [
      {
        label: "Overview",
        href: "/dashboard/customer",
        icon: LayoutDashboard,
      },
      { label: "My orders", href: "/account/orders", icon: Package },
      { label: "My cart", href: "/cart", icon: ShoppingCart },
      { label: "My profile", href: "/account/profile", icon: UserRound },
      { label: "Shop", href: "/shop", icon: ShoppingBag },
    ];
  }

  if (access === "store_manager") {
    return [
      {
        label: "Overview Dashboard",
        href: "/dashboard/store",
        icon: LayoutDashboard,
        group: "Workspace",
      },
      {
        label: "Inventory Management",
        href: "/dashboard/store/inventory",
        icon: Boxes,
        group: "Workspace",
      },
      {
        label: "Reports & Analytics",
        href: "/dashboard/store/analytics",
        icon: BarChart3,
        group: "Workspace",
      },
      {
        label: "Product Management",
        href: "/dashboard/store/products",
        icon: Package,
        group: "Operations",
      },
      {
        label: "Order Management",
        href: "/dashboard/store/orders",
        icon: ClipboardList,
        group: "Operations",
      },
      {
        label: "My Profile",
        href: "/dashboard/store/profile",
        icon: UserRound,
        group: "Account",
      },
    ];
  }

  if (access === "admin") {
    return [
      {
        label: "Overview Dashboard",
        href: "/dashboard/admin",
        icon: LayoutDashboard,
        group: "Workspace",
      },
      {
        label: "Reports & Analytics",
        href: "/dashboard/admin/analytics",
        icon: BarChart3,
        group: "Workspace",
      },
      {
        label: "Homepage Banners",
        href: "/dashboard/admin/banners",
        icon: ImageIcon,
        group: "Workspace",
      },
      {
        label: "Users & Managers",
        href: "/dashboard/admin/users",
        icon: Users,
        group: "Management",
      },
      {
        label: "Manager Approvals",
        href: "/dashboard/admin/approvals",
        icon: ShieldCheck,
        group: "Management",
      },
      {
        label: "Product Management",
        href: "/dashboard/products",
        icon: Package,
        group: "Management",
      },
      {
        label: "Transaction & Payment",
        href: "/dashboard/admin/transactions",
        icon: CreditCard,
        group: "Management",
      },
      {
        label: "Admin Profile",
        href: "/dashboard/admin/profile",
        icon: Store,
        group: "Account",
      },
      {
        label: "My Profile",
        href: "/dashboard/admin/profile",
        icon: UserRound,
        group: "Account",
      },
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
      className="flex min-h-screen items-center justify-center bg-panel-canvas p-6"
      role="status"
    >
      <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-6 py-4 shadow-card">
        <LoaderCircle className="h-5 w-5 animate-spin text-panel-forest" />
        <span className="text-sm font-medium text-panel-gray">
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
    <main className="flex min-h-screen items-center justify-center bg-panel-canvas p-6">
      <section
        role="alert"
        className="w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-7 shadow-card"
      >
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-panel-gray">
          {message}
        </p>
        {showSignIn ? (
          <Link
            href="/sign-in"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-panel-forest px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-panel-deep"
          >
            Sign in <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-panel-forest px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-panel-deep"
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
  dark = false,
  collapsible = false,
  onNavigate,
}: {
  access: DashboardAccess;
  pathname: string;
  dark?: boolean;
  collapsible?: boolean;
  onNavigate?: () => void;
}) {
  const links = linksForAccess(access);
  const groupedLinks = links.reduce<Array<{ group: string | null; items: DashboardLink[] }>>(
    (acc, item) => {
      const groupName = item.group ?? null;
      const existing = acc.find((entry) => entry.group === groupName);
      if (existing) {
        existing.items.push(item);
      } else {
        acc.push({ group: groupName, items: [item] });
      }
      return acc;
    },
    [],
  );

  return (
    <nav aria-label="Dashboard navigation" className="space-y-5">
      {groupedLinks.map(({ group, items }) => (
        <div key={group ?? "default"} className="space-y-1">
          {group && (
            <p
              className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider ${
                dark ? "text-emerald-200/65" : "text-muted-foreground"
              } ${collapsible ? "group-has-[#sidebar-collapse:checked]:hidden" : ""}`}
            >
              {group}
            </p>
          )}
          {items.map(({ label, href, icon: Icon }) => {
            const isRootOverview =
              href === "/dashboard/admin" ||
              href === "/dashboard/store" ||
              href === "/dashboard/customer";
            const isActive = isRootOverview
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                title={label}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                  collapsible
                    ? "group-has-[#sidebar-collapse:checked]:justify-center group-has-[#sidebar-collapse:checked]:px-0"
                    : ""
                } ${
                  dark
                    ? isActive
                      ? "bg-panel-fresh/95 font-semibold text-white shadow-sm ring-1 ring-white/15 focus-visible:ring-white"
                      : "font-medium text-emerald-50/85 hover:bg-white/10 hover:text-white focus-visible:ring-emerald-300"
                    : isActive
                      ? "bg-forest-50 font-semibold text-forest-900 ring-1 ring-forest-200/70 focus-visible:ring-ring"
                      : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-ring"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    dark
                      ? isActive
                        ? "text-white"
                        : "text-emerald-200/80"
                      : isActive
                        ? "text-primary"
                        : ""
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`truncate whitespace-nowrap ${
                    collapsible ? "group-has-[#sidebar-collapse:checked]:hidden" : ""
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      ))}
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

  const isStaffPanel = access === "admin" || access === "store_manager";
  const pageHeading = getPageHeading(access, pathname);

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

  if (!isStaffPanel) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-white lg:flex">
          <div className="border-b border-border/70 px-6 py-5">
            <BrandLogo imageClassName="h-14 w-auto object-contain" />
            <p className="mt-1.5 text-xs font-medium text-muted-foreground">
              {ROLE_LABELS[access]} workspace
            </p>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-5">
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

  return (
    <div className="group min-h-screen bg-panel-canvas text-slate-900">
      <input
        id="sidebar-collapse"
        type="checkbox"
        className="peer sr-only"
        aria-label="Collapse desktop sidebar"
      />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-panel-deep/60 bg-gradient-to-b from-panel-deep via-panel-forest to-panel-deep text-white transition-[width] duration-200 group-has-[#sidebar-collapse:checked]:w-[4.75rem] lg:flex">
        <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-4">
          <div className="flex items-center justify-between gap-2 group-has-[#sidebar-collapse:checked]:justify-center">
            <div className="rounded-xl bg-white px-2.5 py-1.5 shadow-sm group-has-[#sidebar-collapse:checked]:hidden">
              <BrandLogo imageClassName="h-10 w-auto object-contain" />
            </div>
            <label
              htmlFor="sidebar-collapse"
              title="Toggle sidebar width"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-100/85 transition-colors hover:bg-white/10 hover:text-white group-has-[#sidebar-collapse:focus-visible]:ring-2 group-has-[#sidebar-collapse:focus-visible]:ring-emerald-300"
            >
              <PanelLeftClose
                className="h-4 w-4 group-has-[#sidebar-collapse:checked]:hidden"
                aria-hidden="true"
              />
              <PanelLeftOpen
                className="hidden h-4 w-4 group-has-[#sidebar-collapse:checked]:block"
                aria-hidden="true"
              />
              <span className="sr-only">Toggle sidebar</span>
            </label>
          </div>
          <p className="px-1 text-xs font-medium text-emerald-100/75 group-has-[#sidebar-collapse:checked]:hidden">
            {ROLE_LABELS[access]} workspace
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          <DashboardNavigation
            access={access}
            pathname={pathname}
            dark
            collapsible
          />
        </div>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-emerald-50/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 group-has-[#sidebar-collapse:checked]:justify-center group-has-[#sidebar-collapse:checked]:px-0"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-emerald-200/80" aria-hidden="true" />
            <span className="truncate whitespace-nowrap group-has-[#sidebar-collapse:checked]:hidden">
              Sign out
            </span>
          </button>
        </div>
      </aside>

      <div className="transition-[padding] duration-200 lg:pl-64 group-has-[#sidebar-collapse:checked]:lg:pl-[4.75rem]">
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open dashboard navigation"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-panel-forest lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <BrandLogo imageClassName="h-9 w-auto shrink-0 object-contain lg:hidden" />
              <div className="hidden min-w-0 lg:block">
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-1.5 text-xs font-medium text-panel-gray"
                >
                  <span className="whitespace-nowrap">GreenBasket</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="whitespace-nowrap">{ROLE_LABELS[access]}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="truncate text-panel-forest">{pageHeading}</span>
                </nav>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={signOut}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:border-panel-forest/30 hover:bg-panel-canvas hover:text-panel-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-panel-forest"
              >
                <LogOut className="h-4 w-4 text-panel-gray" aria-hidden="true" />
                <span className="hidden whitespace-nowrap sm:inline">Sign out</span>
              </button>
            </div>
          </header>

          {signOutError && (
            <p
              role="alert"
              className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6 lg:mx-8"
            >
              {signOutError}
            </p>
          )}

          <SheetContent
            side="left"
            className="flex w-72 max-w-[85vw] flex-col border-r-0 bg-gradient-to-b from-panel-deep via-panel-forest to-panel-deep p-0 text-white lg:hidden"
          >
            <SheetHeader className="border-b border-white/10 px-5 py-5 pr-14 text-left">
              <SheetTitle>
                <span className="inline-flex rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
                  <BrandLogo
                    onClick={() => setMobileMenuOpen(false)}
                    imageClassName="h-10 w-auto object-contain"
                  />
                </span>
              </SheetTitle>
              <SheetDescription className="text-emerald-100/75">
                {ROLE_LABELS[access]} workspace
              </SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              <DashboardNavigation
                access={access}
                pathname={pathname}
                dark
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOut();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-emerald-50/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-[18px] w-[18px] text-emerald-200/80" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </SheetContent>
        </Sheet>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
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
    const destination =
      pathname === "/dashboard" && access === "customer"
        ? "/"
        : getDashboardRedirect(pathname, access);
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

  if (
    (pathname === "/dashboard" && access === "customer") ||
    getDashboardRedirect(pathname, access)
  ) {
    return <DashboardLoading />;
  }

  return (
    <DashboardShell access={access} pathname={pathname}>
      {children}
    </DashboardShell>
  );
}
