"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Home,
  Info,
  LayoutGrid,
  Menu,
  PackageCheck,
  Search,
  ShoppingBag,
  ShoppingCart,
  Star,
  Tag,
  User,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { authClient } from "@/lib/auth";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import type { Cart } from "@/lib/cart-checkout";
import {
  classifyDashboardProfile,
  getDashboardRedirect,
  type DashboardAccess,
} from "@/lib/dashboard-routing";

interface NavCategory {
  id: string;
  name: string;
  slug: string;
}

function CartLink({
  cartCount,
  mobile = false,
}: {
  cartCount: number;
  mobile?: boolean;
}) {
  if (mobile) {
    return (
      <Link
        href="/cart"
        className="relative inline-flex min-h-11 w-full items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-forest-50 hover:text-forest-900"
        aria-label={`Cart${cartCount ? `, ${cartCount} items` : ""}`}
      >
        <ShoppingCart className="h-4 w-4 shrink-0 text-primary" />
        <span>Cart</span>
        <span
          aria-live="polite"
          className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums ${
            cartCount > 0
              ? "bg-primary text-primary-foreground"
              : "border border-forest-200/70 bg-forest-50 text-forest-800"
          }`}
        >
          {cartCount}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/cart"
      className="relative inline-flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      aria-label={`Cart${cartCount ? `, ${cartCount} items` : ""}`}
    >
      <span className="relative inline-flex">
        <ShoppingCart className="h-5 w-5 shrink-0 text-white" />
        <span
          aria-live="polite"
          className={`absolute -right-2.5 -top-2 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums shadow-sm ${
            cartCount > 0
              ? "bg-red-600 text-white"
              : "bg-white/20 text-white/95"
          }`}
        >
          {cartCount}
        </span>
      </span>
      <span className="font-semibold">Cart</span>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, loading } = useAuth();
  const [dashboardHref, setDashboardHref] = React.useState("/dashboard");
  const [cartCount, setCartCount] = React.useState(0);
  const [dashboardAccess, setDashboardAccess] =
    React.useState<DashboardAccess | null>(null);
  const [signOutError, setSignOutError] = React.useState<string | null>(null);
  const [navbarSearch, setNavbarSearch] = React.useState("");
  const [searchSuggestions, setSearchSuggestions] = React.useState<
    Array<{ id: string; name: string; slug: string; image?: string }>
  >([]);
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [isSearching, setIsSearching] = React.useState(false);
  const [navCategories, setNavCategories] = React.useState<NavCategory[]>([]);

  const visibleCartCount = isAuthenticated ? cartCount : 0;
  const visibleDashboardHref = isAuthenticated ? dashboardHref : "/dashboard";
  const showCustomerLinks = !isAuthenticated || dashboardAccess === "customer";
  const profileName = user?.name?.trim() || "Profile";
  const profileInitials =
    profileName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "P";
  const profileImage =
    typeof user?.image === "string" && /^https?:\/\//i.test(user.image)
      ? user.image
      : undefined;

  React.useEffect(() => {
    let cancelled = false;
    api
      .get<NavCategory[]>("/api/categories/fixed", { cache: "no-store" })
      .then((cats) => {
        if (!cancelled && Array.isArray(cats)) {
          setNavCategories(cats);
        }
      })
      .catch(() => {
        // Silent fallback — dropdown still renders "All Products"
      });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    let cartCountListener: (() => void) | null = null;
    const loadCartCount = () => {
      if (cancelled) return;
      api
        .get<Cart | null>("/api/carts", { cache: "no-store" })
        .then((cart) => {
          if (!cancelled) {
            setCartCount(
              cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0,
            );
          }
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          console.error("Could not load cart count:", error);
          setCartCount(0);
        });
    };

    api
      .get<unknown>("/api/dashboard/me", { cache: "no-store" })
      .then((profile) => {
        if (cancelled) return;
        const access = classifyDashboardProfile(profile);
        setDashboardAccess(access);
        setDashboardHref(
          getDashboardRedirect("/dashboard", access) ?? "/dashboard",
        );
        if (access === "customer") {
          cartCountListener = loadCartCount;
          loadCartCount();
          window.addEventListener("greenbasket:cart-updated", loadCartCount);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDashboardAccess("invalid");
          console.error("Could not load dashboard role:", error);
        }
      });

    return () => {
      cancelled = true;
      if (cartCountListener) {
        window.removeEventListener(
          "greenbasket:cart-updated",
          cartCountListener,
        );
      }
    };
  }, [isAuthenticated]);

  const signOut = async () => {
    setSignOutError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(result.error.message || "Unable to sign out.");
        return;
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/sign-in";
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to sign out.",
      );
    }
  };

  const submitNavbarSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = navbarSearch.trim();
    router.push(query ? `/shop?search=${encodeURIComponent(query)}` : "/shop");
    setShowSuggestions(false);
  };

  React.useEffect(() => {
    const query = navbarSearch.trim();
    if (query.length < 1) {
      queueMicrotask(() => {
        setSearchSuggestions([]);
        setShowSuggestions(false);
        setIsSearching(false);
      });
      return;
    }

    const controller = new AbortController();
    queueMicrotask(() => setIsSearching(true));
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/products?search=${encodeURIComponent(query)}&page=1&limit=6&sortBy=name`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) throw new Error("Search suggestions failed");
        const payload = await response.json();
        const data =
          payload?.data && Array.isArray(payload.data.products)
            ? payload.data
            : payload && Array.isArray(payload.products)
              ? payload
              : null;
        const suggestions = Array.isArray(data?.products)
          ? data.products
              .slice(0, 6)
              .map((product: Record<string, unknown>) => ({
                id: String(product._id ?? product.id ?? ""),
                name: typeof product.name === "string" ? product.name : "",
                slug: typeof product.slug === "string" ? product.slug : "",
                image: Array.isArray(product.images)
                  ? product.images.find(
                      (image): image is string =>
                        typeof image === "string" &&
                        /^https?:\/\//i.test(image),
                    )
                  : undefined,
              }))
              .filter(
                (product: { id: string; name: string; slug: string }) =>
                  product.name && product.slug,
              )
          : [];
        setSearchSuggestions(suggestions);
        setShowSuggestions(true);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Could not load search suggestions:", error);
          setSearchSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [navbarSearch]);

  const isHomePage = pathname === "/";

  if (loading) {
    return (
      <header className="relative z-40 w-full bg-white md:sticky md:top-0 md:shadow-sm">
        {/* Desktop top bar skeleton */}
        <div className="bg-white md:bg-[#0B3B1E]">
          <div className="gb-container flex h-12 items-center justify-between gap-4 md:h-[68px]">
            <div className="flex items-center gap-3 shrink-0">
              <div className="md:hidden">
                <BrandLogo imageClassName="h-8 w-auto object-contain" priority />
              </div>
              <div className="hidden md:flex items-center gap-2.5">
                <BrandLogo
                  className="inline-flex shrink-0 items-center rounded-xl bg-white px-2.5 py-1 shadow-sm"
                  imageClassName="h-9 w-auto object-contain"
                  priority
                />
                <span className="hidden xl:block text-[11px] font-medium text-emerald-100/80">
                  Shop Smart. Live Better.
                </span>
              </div>
            </div>
            {isHomePage && (
              <div className="hidden md:block flex-1 max-w-xl xl:max-w-2xl h-11 rounded-xl bg-white/20 animate-pulse" />
            )}
            <span className="text-xs text-muted-foreground md:text-sm md:text-emerald-100/80">
              Loading...
            </span>
          </div>
        </div>
        {/* Desktop sub-nav strip skeleton */}
        <div className="hidden border-b border-border/80 bg-white md:block">
          <div className="gb-container flex h-11 items-center justify-between gap-4 text-sm text-muted-foreground">
            <span className="inline-flex h-8 w-36 rounded-lg bg-forest-800/15" />
            <div className="flex items-center gap-6">
              <span>Home</span>
              <span>Shop</span>
              <span>Deals</span>
            </div>
            <span className="inline-flex h-8 w-28 rounded-lg bg-forest-900/10" />
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="relative z-40 w-full bg-white md:sticky md:top-0 md:shadow-[0_2px_16px_-6px_rgba(11,59,30,0.16)]">
        {/* Primary bar: clean white on mobile (< md), deep forest emerald (#0B3B1E) on desktop (md+) */}
        <div className="border-b border-border/80 bg-white md:border-b-0 md:bg-[#0B3B1E] md:text-white">
          <nav
            aria-label="Main navigation"
            className="gb-container flex h-12 items-center justify-between gap-3 md:h-[68px] md:gap-5 lg:gap-7"
          >
            {/* Brand Lockup */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="md:hidden">
                <BrandLogo
                  imageClassName="h-8 w-auto object-contain sm:h-9"
                  priority
                />
              </div>
              <div className="hidden md:flex items-center gap-2.5">
                <BrandLogo
                  className="inline-flex shrink-0 items-center rounded-xl bg-white px-2.5 py-1 shadow-sm transition-transform hover:scale-[1.01]"
                  imageClassName="h-9 w-auto object-contain"
                  priority
                />
                <div className="hidden xl:flex flex-col leading-tight">
                  <span className="text-[11px] font-medium tracking-wide text-emerald-100/85">
                    Shop Smart. Live Better.
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop Integrated Search Bar — ONLY on Homepage */}
            {isHomePage && (
              <form
                onSubmit={submitNavbarSearch}
                className="relative hidden md:flex flex-1 max-w-xl xl:max-w-2xl"
                role="search"
              >
                <div className="flex h-11 w-full items-center overflow-hidden rounded-xl bg-white p-1 shadow-sm ring-1 ring-white/20 transition-all focus-within:ring-2 focus-within:ring-emerald-300">
                  <input
                    type="search"
                    value={navbarSearch}
                    onChange={(event) => setNavbarSearch(event.target.value)}
                    maxLength={200}
                    placeholder="Search for products..."
                    aria-label="Search products"
                    className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-sm text-foreground placeholder:text-slate-400 outline-none"
                    onFocus={() => {
                      if (searchSuggestions.length > 0) setShowSuggestions(true);
                    }}
                  />
                  <button
                    type="submit"
                    aria-label="Search"
                    className="inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-lg bg-[#16803D] text-white shadow-sm transition-colors hover:bg-[#146B33]"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {showSuggestions && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-border/90 bg-white text-foreground shadow-card-hover">
                    {isSearching ? (
                      <p className="px-4 py-3 text-sm text-muted-foreground">
                        Searching...
                      </p>
                    ) : searchSuggestions.length > 0 ? (
                      <ul role="listbox" className="divide-y divide-border/60">
                        {searchSuggestions.map((product) => (
                          <li key={product.id}>
                            <Link
                              href={`/product/${encodeURIComponent(product.slug)}`}
                              onClick={() => setShowSuggestions(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-forest-50"
                            >
                              {product.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.image}
                                  alt=""
                                  className="h-10 w-10 rounded-lg border border-border/60 object-cover"
                                />
                              ) : (
                                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-50">
                                  <Search className="h-4 w-4 text-forest-700" />
                                </span>
                              )}
                              <span className="line-clamp-1 font-medium">
                                {product.name}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-4 py-3 text-sm text-muted-foreground">
                        No matching products
                      </p>
                    )}
                  </div>
                )}
              </form>
            )}

            {/* Desktop Right Actions */}
            <div className="hidden md:flex items-center gap-3 lg:gap-4 shrink-0">
              {isAuthenticated ? (
                <>
                  {dashboardAccess && dashboardAccess !== "customer" && (
                    <Link
                      href={visibleDashboardHref}
                      className="whitespace-nowrap shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      Dashboard
                    </Link>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex h-10 max-w-[13rem] items-center gap-2 rounded-xl px-2.5 text-left text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                      >
                        <Avatar className="h-7 w-7 border border-white/25">
                          {profileImage && (
                            <AvatarImage src={profileImage} alt="" />
                          )}
                          <AvatarFallback className="bg-[#16803D] text-[10px] font-bold text-white">
                            {profileInitials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="flex flex-col leading-tight min-w-0">
                          <span className="text-[10px] font-medium text-emerald-100/75">
                            Account
                          </span>
                          <span className="truncate text-xs font-semibold text-white">
                            {profileName}
                          </span>
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-emerald-100/80" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel className="truncate font-medium text-foreground">
                        {user?.email || "My account"}
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/account/profile" className="cursor-pointer">
                          Profile settings
                        </Link>
                      </DropdownMenuItem>
                      {dashboardAccess === "customer" && (
                        <>
                          <DropdownMenuItem asChild>
                            <Link
                              href="/account/orders"
                              className="cursor-pointer"
                            >
                              My orders
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href="/account/addresses"
                              className="cursor-pointer"
                            >
                              Delivery addresses
                            </Link>
                          </DropdownMenuItem>
                        </>
                      )}
                      {dashboardAccess && dashboardAccess !== "customer" && (
                        <DropdownMenuItem asChild>
                          <Link
                            href={visibleDashboardHref}
                            className="cursor-pointer"
                          >
                            Dashboard
                          </Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onSelect={() => void signOut()}
                        className="cursor-pointer text-red-700 focus:bg-red-50 focus:text-red-800"
                      >
                        Sign out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/sign-in"
                    className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl px-2.5 text-white transition-colors hover:bg-white/10"
                  >
                    <User className="h-4.5 w-4.5 shrink-0 text-emerald-100" />
                    <span className="flex flex-col leading-tight">
                      <span className="text-[10px] font-medium text-emerald-100/75">
                        Account
                      </span>
                      <span className="text-xs font-semibold text-white">
                        Sign In
                      </span>
                    </span>
                  </Link>
                  <Link
                    href="/sign-up"
                    className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-[#16803D] px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#199347]"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              {showCustomerLinks && <CartLink cartCount={visibleCartCount} />}
            </div>

            {signOutError && (
              <p role="alert" className="sr-only">
                {signOutError}
              </p>
            )}

            {/* Mobile right actions (untouched compact UX) */}
            <div className="flex items-center gap-1.5 md:hidden">
              {showCustomerLinks && (
                <Link
                  href="/cart"
                  aria-label={`Cart${visibleCartCount ? `, ${visibleCartCount} items` : ""}`}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-foreground transition-colors hover:bg-forest-50"
                >
                  <ShoppingCart className="h-4 w-4" />
                  {visibleCartCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-md bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground">
                      {visibleCartCount}
                    </span>
                  )}
                </Link>
              )}
              <Sheet>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open navigation menu"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-foreground transition-colors hover:bg-forest-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Menu className="h-4.5 w-4.5" />
                  </button>
                </SheetTrigger>

                <SheetContent className="flex w-[85vw] max-w-sm flex-col bg-white p-0 shadow-card-hover">
                  <SheetHeader className="border-b border-border/80 px-5 py-4 pr-14 text-left">
                    <BrandLogo imageClassName="h-10 w-auto object-contain" />
                  </SheetHeader>

                  <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-4">
                    <Link
                      href="/"
                      className="flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-forest-50 hover:text-forest-900"
                    >
                      Home
                    </Link>
                    <Link
                      href="/shop"
                      className="flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-forest-50 hover:text-forest-900"
                    >
                      Shop
                    </Link>
                    {showCustomerLinks && (
                      <CartLink cartCount={visibleCartCount} mobile />
                    )}

                    <div className="my-2 h-px bg-border/80" />

                    {isAuthenticated ? (
                      <>
                        <Link
                          href={visibleDashboardHref}
                          className="flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-forest-50 hover:text-forest-900"
                        >
                          Dashboard
                        </Link>
                        {dashboardAccess === "customer" && (
                          <>
                            <Link
                              href="/account/orders"
                              className="flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-forest-50 hover:text-forest-900"
                            >
                              My orders
                            </Link>
                            <Link
                              href="/account/addresses"
                              className="flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-forest-50 hover:text-forest-900"
                            >
                              Delivery addresses
                            </Link>
                          </>
                        )}
                        <Link
                          href="/account/profile"
                          className="flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-forest-50 hover:text-forest-900"
                        >
                          Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => void signOut()}
                          className="mt-2 flex min-h-11 w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
                        >
                          Sign out
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col gap-2 pt-1">
                        <Link
                          href="/sign-in"
                          className="flex min-h-11 items-center justify-center rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-forest-50"
                        >
                          Sign in
                        </Link>
                        <Link
                          href="/sign-up"
                          className="flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-forest-900"
                        >
                          Sign up
                        </Link>
                      </div>
                    )}
                  </div>

                  <SheetFooter className="border-t border-border/80 p-4">
                    <SheetClose className="hidden sm:block text-sm text-muted-foreground hover:text-foreground">
                      Close
                    </SheetClose>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </nav>
        </div>

        {/* Desktop Secondary Category & Nav Bar (md+) */}
        <div className="hidden border-b border-border/80 bg-white md:block">
          <div className="gb-container flex h-12 items-center justify-between gap-4">
            {/* All Categories Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-3.5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>All Categories</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 opacity-90"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-80 w-60 overflow-y-auto"
              >
                <DropdownMenuItem asChild>
                  <Link href="/shop" className="cursor-pointer font-semibold">
                    Browse All Products
                  </Link>
                </DropdownMenuItem>
                {navCategories.length > 0 && <DropdownMenuSeparator />}
                {navCategories.map((category) => (
                  <DropdownMenuItem key={category.id} asChild>
                    <Link
                      href={`/shop?fixedCategorySlug=${encodeURIComponent(category.slug)}`}
                      className="cursor-pointer"
                    >
                      {category.name}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Primary Links */}
            <nav
              aria-label="Category bar navigation"
              className="flex items-center gap-5 lg:gap-8"
            >
              <Link
                href="/"
                className={`relative inline-flex h-12 items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold transition-colors ${
                  isHomePage
                    ? "text-[#14532D] after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-[#16803D]"
                    : "text-foreground/80 hover:text-[#14532D]"
                }`}
              >
                <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Home</span>
              </Link>
              <Link
                href="/shop"
                className={`relative inline-flex h-12 items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold transition-colors ${
                  pathname.startsWith("/shop")
                    ? "text-[#14532D] after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-[#16803D]"
                    : "text-foreground/80 hover:text-[#14532D]"
                }`}
              >
                <ShoppingBag
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Shop</span>
              </Link>
              <Link
                href="/#special-offers"
                className="inline-flex h-12 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-foreground/80 transition-colors hover:text-[#14532D]"
              >
                <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Deals</span>
              </Link>
              <Link
                href="/#why-choose-us"
                className="hidden lg:inline-flex h-12 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-foreground/80 transition-colors hover:text-[#14532D]"
              >
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>About</span>
              </Link>
              <Link
                href="/account/orders"
                className={`relative inline-flex h-12 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium transition-colors ${
                  pathname.startsWith("/account/orders")
                    ? "text-[#14532D] font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-[#16803D]"
                    : "text-foreground/80 hover:text-[#14532D]"
                }`}
              >
                <PackageCheck
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Orders</span>
              </Link>
            </nav>

            {/* Right Special Offers Pill Button */}
            <Link
              href="/#special-offers"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0B3B1E] px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D]"
            >
              <Star
                className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              <span>Special Offers</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar — ONLY on Homepage */}
        {isHomePage && (
          <div className="border-t border-border/70 bg-white md:hidden">
            <form
              onSubmit={submitNavbarSearch}
              className="gb-container flex gap-1.5 py-1.5"
              role="search"
            >
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={navbarSearch}
                  onChange={(event) => setNavbarSearch(event.target.value)}
                  maxLength={200}
                  placeholder="Search groceries, produce..."
                  aria-label="Search products"
                  className="gb-field h-9 min-h-9 py-1.5 pl-8 pr-2.5 text-[13px]"
                  onFocus={() => {
                    if (searchSuggestions.length > 0) setShowSuggestions(true);
                  }}
                />
                {showSuggestions && (
                  <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-xl border border-border/80 bg-white shadow-card-hover">
                    {isSearching ? (
                      <p className="px-4 py-3 text-sm text-muted-foreground">
                        Searching...
                      </p>
                    ) : searchSuggestions.length > 0 ? (
                      <ul role="listbox" className="divide-y divide-border/60">
                        {searchSuggestions.map((product) => (
                          <li key={product.id}>
                            <Link
                              href={`/product/${encodeURIComponent(product.slug)}`}
                              onClick={() => setShowSuggestions(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-forest-50"
                            >
                              {product.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.image}
                                  alt=""
                                  className="h-10 w-10 rounded-lg object-cover"
                                />
                              ) : (
                                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-forest-50">
                                  <Search className="h-4 w-4 text-forest-700" />
                                </span>
                              )}
                              <span className="line-clamp-2 font-medium">
                                {product.name}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-4 py-3 text-sm text-muted-foreground">
                        No matching products
                      </p>
                    )}
                  </div>
                )}
              </div>
              <button
                type="submit"
                className="h-9 shrink-0 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile bottom tab bar for one-handed thumb navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div
          className={`grid h-14 items-center ${
            showCustomerLinks ? "grid-cols-4" : "grid-cols-3"
          }`}
        >
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              pathname === "/"
                ? "font-semibold text-primary"
                : "text-muted-foreground active:text-primary"
            }`}
          >
            <Home className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="whitespace-nowrap">Home</span>
          </Link>
          <Link
            href="/shop"
            aria-current={pathname.startsWith("/shop") ? "page" : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              pathname.startsWith("/shop")
                ? "font-semibold text-primary"
                : "text-muted-foreground active:text-primary"
            }`}
          >
            <LayoutGrid className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="whitespace-nowrap">Shop</span>
          </Link>
          {showCustomerLinks && (
            <Link
              href="/cart"
              aria-current={pathname.startsWith("/cart") ? "page" : undefined}
              aria-label={`Cart${visibleCartCount ? `, ${visibleCartCount} items` : ""}`}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                pathname.startsWith("/cart")
                  ? "font-semibold text-primary"
                  : "text-muted-foreground active:text-primary"
              }`}
            >
              <span className="relative inline-flex">
                <ShoppingCart className="h-[19px] w-[19px]" aria-hidden="true" />
                {visibleCartCount > 0 && (
                  <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold tabular-nums text-primary-foreground">
                    {visibleCartCount}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap">Cart</span>
            </Link>
          )}
          <Link
            href={isAuthenticated ? visibleDashboardHref : "/sign-in"}
            aria-current={
              pathname.startsWith("/account") ||
              pathname.startsWith("/dashboard") ||
              pathname.startsWith("/sign-in")
                ? "page"
                : undefined
            }
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              pathname.startsWith("/account") ||
              pathname.startsWith("/dashboard") ||
              pathname.startsWith("/sign-in")
                ? "font-semibold text-primary"
                : "text-muted-foreground active:text-primary"
            }`}
          >
            <User className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {isAuthenticated ? "Account" : "Sign in"}
            </span>
          </Link>
        </div>
      </nav>
    </>
  );
}
