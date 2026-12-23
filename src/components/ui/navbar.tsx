"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, Menu, ShoppingCart, Sparkles } from "lucide-react";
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
import { api } from "@/lib/api";
import type { Cart } from "@/lib/cart-checkout";
import {
  classifyDashboardProfile,
  getDashboardRedirect,
  type DashboardAccess,
} from "@/lib/dashboard-routing";

function CartLink({
  count,
  mobile = false,
}: {
  count: number;
  mobile?: boolean;
}) {
  return (
    <Link
      href="/cart"
      className={`relative inline-flex items-center gap-1.5 ${
        mobile
          ? "py-2 px-4 text-gray-700 hover:bg-gray-100 rounded"
          : "text-gray-600 hover:text-green-600"
      } transition-colors`}
      aria-label={`Cart${count ? `, ${count} items` : ""}`}
    >
      <ShoppingCart className="h-4 w-4" />
      Cart
      <span
        aria-live="polite"
        className="inline-flex min-w-5 items-center justify-center rounded-full bg-green-100 px-1.5 text-xs font-semibold text-green-800"
      >
        {count}
      </span>
    </Link>
  );
}

export function Navbar() {
  const { user, isAuthenticated, loading } = useAuth();
  const [accessState, setAccessState] = React.useState<{
    userId: string;
    access: DashboardAccess;
  } | null>(null);
  const [cartState, setCartState] = React.useState<{
    userId: string;
    count: number;
  } | null>(null);
  const [signOutError, setSignOutError] = React.useState<string | null>(null);
  const dashboardAccess =
    user?.id && accessState?.userId === user.id ? accessState.access : null;
  const dashboardHref =
    getDashboardRedirect("/dashboard", dashboardAccess ?? "invalid") ??
    "/dashboard";
  const cartCount =
    user?.id && cartState?.userId === user.id ? cartState.count : 0;

  const visibleDashboardHref = isAuthenticated ? dashboardHref : "/dashboard";

  React.useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    let cancelled = false;
    let loadCartCount: (() => void) | null = null;
    const userId = user.id;

    api
      .get<unknown>("/api/dashboard/me", { cache: "no-store" })
      .then((profile) => {
        if (cancelled) return;
        const access = classifyDashboardProfile(profile);
        setAccessState({ userId, access });
        if (access !== "customer") {
          return;
        }

        loadCartCount = () => {
          api
            .get<Cart | null>("/api/carts", { cache: "no-store" })
            .then((cart) => {
              if (!cancelled) {
                setCartState({
                  userId,
                  count:
                    cart?.items.reduce(
                      (total, item) => total + item.quantity,
                      0,
                    ) ?? 0,
                });
              }
            })
            .catch((error: unknown) => {
              if (cancelled) return;
              console.error("Could not load cart count:", error);
              setCartState({ userId, count: 0 });
            });
        };
        loadCartCount();
        window.addEventListener("greenbasket:cart-updated", loadCartCount);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setAccessState({ userId, access: "invalid" });
          console.error("Could not load dashboard role:", error);
        }
      });

    return () => {
      cancelled = true;
      if (loadCartCount) {
        window.removeEventListener("greenbasket:cart-updated", loadCartCount);
      }
    };
  }, [isAuthenticated, user?.id]);

  const showCustomerLinks = !isAuthenticated || dashboardAccess === "customer";

  const signOut = async () => {
    setSignOutError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(result.error.message || "Unable to sign out.");
        return;
      }
      window.location.href = "/sign-in";
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to sign out.",
      );
    }
  };

  if (loading) {
    return (
      <div className="flex h-16 w-full items-center justify-center gap-3">
        <BrandLogo imageClassName="h-14 w-auto object-contain" />
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <nav className="bg-white border-b border-border px-4 sm:px-6 h-16 flex items-center justify-between sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <BrandLogo imageClassName="h-14 w-auto object-contain" priority />
      </div>

      <div className="hidden sm:flex items-center gap-6">
        <Link
          href="/"
          className="text-gray-600 hover:text-green-600 transition-colors"
        >
          Home
        </Link>
        <Link
          href="/shop"
          className="text-gray-600 hover:text-green-600 transition-colors"
        >
          Shop
        </Link>
        <Link
          href="/ai-assistant"
          className="inline-flex items-center gap-1.5 text-gray-600 hover:text-green-600 transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          AI Assistant
        </Link>
        {showCustomerLinks && <CartLink count={cartCount} />}

        {isAuthenticated ? (
          <>
            <Link href={visibleDashboardHref} className="text-gray-600 hover:text-green-600 transition-colors">
              Dashboard
            </Link>
            {dashboardAccess === "customer" && (
              <Link href="/account/orders" className="text-gray-600 hover:text-green-600 transition-colors">
                My orders
              </Link>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="inline-flex items-center gap-1 text-gray-600 hover:text-green-600">
                  {user?.name || "Profile"}
                  <ChevronDown className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user?.email || "My account"}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/account/profile">Profile settings</Link>
                </DropdownMenuItem>
                {dashboardAccess === "customer" && (
                  <DropdownMenuItem asChild>
                    <Link href="/account/addresses">Delivery addresses</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => void signOut()}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <>
            <Link
              href="/sign-in"
              className="text-gray-600 hover:text-green-600 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="text-gray-600 hover:text-green-600 transition-colors"
            >
              Sign up
            </Link>
          </>
        )}
      </div>

      {signOutError && (
        <p role="alert" className="sr-only">
          {signOutError}
        </p>
      )}

      {/* Mobile menu button */}
      <Sheet>
        <SheetTrigger asChild>
          <button className="sm:hidden p-2">
            <Menu className="h-6 w-6" />
          </button>
        </SheetTrigger>

        <SheetContent className="w-full sm:max-w-sm bg-white shadow-lg pt-6">
          <SheetHeader>
            <BrandLogo imageClassName="h-14 w-auto object-contain" />
          </SheetHeader>

          <SheetFooter className="pt-4 flex-col items-stretch gap-2">
            <Link href="/" className="py-2 px-4 text-gray-700 hover:bg-gray-100 rounded">
              Home
            </Link>
            <Link href="/shop" className="py-2 px-4 text-gray-700 hover:bg-gray-100 rounded">
              Shop
            </Link>
            <Link
              href="/ai-assistant"
              className="inline-flex items-center gap-1.5 py-2 px-4 text-gray-700 hover:bg-gray-100 rounded"
            >
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </Link>
            {showCustomerLinks && <CartLink count={cartCount} mobile />}
            {isAuthenticated ? (
              <>
                <Link href={visibleDashboardHref} className="py-2 px-4 text-gray-700 hover:bg-gray-100 rounded">
                  Dashboard
                </Link>
                <Link href="/account/profile" className="py-2 px-4 text-gray-700 hover:bg-gray-100 rounded">
                  Profile
                </Link>
                {dashboardAccess === "customer" && (
                  <Link href="/account/orders" className="py-2 px-4 text-gray-700 hover:bg-gray-100 rounded">
                    My orders
                  </Link>
                )}
                {dashboardAccess === "customer" && (
                  <Link href="/account/addresses" className="py-2 px-4 text-gray-700 hover:bg-gray-100 rounded">
                    Delivery addresses
                  </Link>
                )}
                <button onClick={() => void signOut()} className="text-red-600 hover:text-red-800">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="block py-2 px-4 hover:bg-gray-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="block py-2 px-4 hover:bg-gray-100"
                >
                  Sign up
                </Link>
              </>
            )}

            <SheetClose className="hidden sm:block">Close</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
