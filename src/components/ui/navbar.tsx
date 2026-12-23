"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Home,
  LayoutGrid,
  Menu,
  Search,
  ShoppingCart,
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

function CartLink({
  cartCount,
  mobile = false,
}: {
  cartCount: number;
  mobile?: boolean;
}) {
  return (
    <Link
      href="/cart"
      className={`relative inline-flex items-center gap-2 whitespace-nowrap shrink-0 text-sm font-medium transition-all ${
        mobile
          ? "min-h-11 w-full rounded-lg px-3.5 py-2.5 text-foreground hover:bg-forest-50 hover:text-forest-900"
          : "h-10 rounded-xl border border-border/80 bg-white px-3 text-foreground shadow-sm hover:border-forest-300 hover:bg-forest-50/70 hover:text-primary"
      }`}
      aria-label={`Cart${cartCount ? `, ${cartCount} items` : ""}`}
    >
      <ShoppingCart className="h-4 w-4 shrink-0 text-primary" />
      <span>Cart</span>
      <span
        aria-live="polite"
        className={`inline-flex min-w-5 h-5 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums ${
          cartCount > 0
            ? "bg-primary text-primary-foreground"
            : "bg-forest-50 text-forest-800 border border-forest-200/70"
        }`}
      >
        {cartCount}
      </span>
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

  const visibleCartCount = isAuthenticated ? cartCount : 0;
  const visibleDashboardHref = isAuthenticated ? dashboardHref : "/dashboard";
  const showCustomerLinks = !isAuthenticated || dashboardAccess === "customer";
  const profileName = user?.name?.trim() || "Profile";
  const profileInitials = profileName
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
        setDashboardHref(getDashboardRedirect("/dashboard", access) ?? "/dashboard");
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
        window.removeEventListener("greenbasket:cart-updated", cartCountListener);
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
      <header className="relative z-40 w-full border-b border-border/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90 md:sticky md:top-0">
        <div className="hidden border-b border-forest-900/10 bg-forest-950 text-forest-50/90 md:block">
          <div className="gb-container flex h-7 items-center justify-between text-[11px] font-medium tracking-wide">
            <p className="truncate">
              Fresh farm-to-door groceries · Same-day local delivery &amp; Cash on Delivery
            </p>
          </div>
        </div>
        <div className="gb-container flex h-12 items-center justify-between gap-4 md:h-[66px]">
          <div className="flex items-center gap-5 shrink-0">
            <BrandLogo imageClassName="h-8 w-auto object-contain sm:h-10 md:h-11" priority />
            <div className="hidden lg:flex items-center gap-2 border-l border-border/80 pl-5 text-sm font-medium text-muted-foreground">
              <span className="px-3 py-1.5">Home</span>
              <span className="px-3 py-1.5">Shop</span>
            </div>
          </div>
          {isHomePage && (
            <div className="hidden md:block flex-1 max-w-xl xl:max-w-2xl h-11 rounded-xl bg-forest-50/70 animate-pulse" />
          )}
          <span className="text-xs text-muted-foreground md:text-sm">Loading...</span>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="relative z-40 w-full border-b border-border/80 bg-white/95 shadow-[0_1px_12px_-4px_rgba(15,52,29,0.08)] backdrop-blur supports-[backdrop-filter]:bg-white/90 md:sticky md:top-0">
        {/* Desktop utility strip */}
        <div className="hidden border-b border-forest-900/10 bg-forest-950 text-forest-50/90 md:block">
          <div className="gb-container flex h-7 items-center justify-between text-[11px] font-medium tracking-wide">
            <p className="truncate">
              Fresh farm-to-door groceries · Same-day local delivery &amp; Cash on Delivery
            </p>
            <div className="flex shrink-0 items-center gap-4">
              <Link
                href="/shop"
                className="text-forest-100/85 transition-colors hover:text-white"
              >
                All Products
              </Link>
              <span className="text-forest-700">|</span>
              <Link
                href="/account/orders"
                className="text-forest-100/85 transition-colors hover:text-white"
              >
                Track Orders
              </Link>
            </div>
          </div>
        </div>

        <nav
          aria-label="Main navigation"
          className="gb-container flex h-12 items-center justify-between gap-3 md:h-[66px] md:gap-5 lg:gap-6"
        >
          <div className="flex items-center gap-5 shrink-0">
            <BrandLogo imageClassName="h-8 w-auto object-contain sm:h-10 md:h-11" priority />
            <div className="hidden lg:flex items-center gap-1 border-l border-border/80 pl-5">
              <Link
                href="/"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  isHomePage
                    ? "bg-forest-50 text-primary font-semibold"
                    : "text-foreground/80 hover:bg-forest-50/60 hover:text-primary"
                }`}
              >
                Home
              </Link>
              <Link
                href="/shop"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  pathname.startsWith("/shop")
                    ? "bg-forest-50 text-primary font-semibold"
                    : "text-foreground/80 hover:bg-forest-50/60 hover:text-primary"
                }`}
              >
                Shop
              </Link>
            </div>
          </div>

          {/* Desktop Integrated Search Bar — ONLY on Homepage */}
          {isHomePage && (
            <form
              onSubmit={submitNavbarSearch}
              className="relative hidden md:flex flex-1 max-w-xl xl:max-w-2xl"
              role="search"
            >
              <div className="flex w-full items-center rounded-xl border border-forest-200/90 bg-forest-50/40 p-1 shadow-inner transition-all focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/15">
                <Search
                  className="pointer-events-none ml-2.5 h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={navbarSearch}
                  onChange={(event) => setNavbarSearch(event.target.value)}
                  maxLength={200}
                  placeholder="Search fresh produce, pantry staples, dairy..."
                  aria-label="Search products"
                  className="h-9 min-w-0 flex-1 bg-transparent px-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 outline-none"
                  onFocus={() => {
                    if (searchSuggestions.length > 0) setShowSuggestions(true);
                  }}
                />
                <button
                  type="submit"
                  className="h-9 shrink-0 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-forest-900"
                >
                  Search
                </button>
              </div>
              {showSuggestions && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-border/90 bg-white shadow-card-hover">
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
                            <span className="line-clamp-1 font-medium">{product.name}</span>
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

        <div className="hidden md:flex items-center gap-3 lg:gap-4 shrink-0">
          <div className="flex lg:hidden items-center gap-4">
            <Link
              href="/"
              className="whitespace-nowrap shrink-0 text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
            >
              Home
            </Link>
            <Link
              href="/shop"
              className="whitespace-nowrap shrink-0 text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
            >
              Shop
            </Link>
          </div>
          {showCustomerLinks && <CartLink cartCount={visibleCartCount} />}

          {isAuthenticated ? (
            <>
              <Link
                href={visibleDashboardHref}
                className="whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-forest-50/70 hover:text-primary"
              >
                Dashboard
              </Link>
              {dashboardAccess === "customer" && (
                <Link
                  href="/account/orders"
                  className="whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-forest-50/70 hover:text-primary"
                >
                  My orders
                </Link>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 max-w-[12rem] items-center gap-2 rounded-xl border border-border bg-forest-50/60 px-2.5 text-sm font-medium text-foreground shadow-sm transition-all hover:border-forest-300 hover:bg-forest-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Avatar className="h-7 w-7">
                      {profileImage && (
                        <AvatarImage src={profileImage} alt="" />
                      )}
                      <AvatarFallback className="bg-primary text-[10px] font-bold text-primary-foreground">
                        {profileInitials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">{profileName}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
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
                    <DropdownMenuItem asChild>
                      <Link href="/account/addresses" className="cursor-pointer">
                        Delivery addresses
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
            <div className="flex items-center gap-2.5 pl-2 border-l border-border">
              <Link
                href="/sign-in"
                className="whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-foreground/85 transition-colors hover:bg-forest-50 hover:text-primary"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex h-9 items-center justify-center whitespace-nowrap shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-forest-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>

        {signOutError && (
          <p role="alert" className="sr-only">
            {signOutError}
          </p>
        )}

        {/* Mobile menu button */}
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
                            <span className="line-clamp-2 font-medium">{product.name}</span>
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
                ? "text-primary font-semibold"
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
                ? "text-primary font-semibold"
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
                  ? "text-primary font-semibold"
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
                ? "text-primary font-semibold"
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
