"use client";

import * as React from "react";
import { Menu, ShoppingCart, Sparkles } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { authClient } from "@/lib/auth";
import { BrandLogo } from "@/components/ui/brand-logo";

export function Navbar() {
  const { user, isAuthenticated, loading } = useAuth();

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
        <a
          href="/"
          className="text-gray-600 hover:text-green-600 transition-colors"
        >
          Home
        </a>
        <a
          href="/shop"
          className="text-gray-600 hover:text-green-600 transition-colors"
        >
          Shop
        </a>
        <a
          href="/ai-assistant"
          className="inline-flex items-center gap-1.5 text-gray-600 hover:text-green-600 transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          AI Assistant
        </a>
        <a
          href="/cart"
          className="inline-flex items-center gap-1.5 text-gray-600 hover:text-green-600 transition-colors"
        >
          <ShoppingCart className="h-4 w-4" />
          Cart
        </a>

        {isAuthenticated ? (
          <>
            <a
              href="/account/orders"
              className="text-gray-600 hover:text-green-600 transition-colors"
            >
              My orders
            </a>
            <a
              href="/account/addresses"
              className="text-gray-600 hover:text-green-600 transition-colors"
            >
              Addresses
            </a>
            <button
              onClick={async () => {
                await authClient.signOut();
                window.location.href = "/sign-in";
              }}
              className="text-gray-600 hover:text-red-500 transition-colors"
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <a
              href="/sign-in"
              className="text-gray-600 hover:text-green-600 transition-colors"
            >
              Sign in
            </a>
            <a
              href="/sign-up"
              className="text-gray-600 hover:text-green-600 transition-colors"
            >
              Sign up
            </a>
          </>
        )}
      </div>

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

          <SheetFooter className="pt-4 justify-end space-x-2">
            <a
              href="/ai-assistant"
              className="inline-flex items-center gap-1.5 py-2 px-4 text-gray-700 hover:bg-gray-100 rounded"
            >
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </a>
            <a
              href="/cart"
              className="inline-flex items-center gap-1.5 py-2 px-4 text-gray-700 hover:bg-gray-100 rounded"
            >
              <ShoppingCart className="h-4 w-4" />
              Cart
            </a>
            {isAuthenticated ? (
              <>
                <button
                  onClick={async () => {
                    await authClient.signOut();
                    window.location.href = "/sign-in";
                  }}
                  className="text-red-600 hover:text-red-800"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <a
                  href="/sign-in"
                  className="block py-2 px-4 hover:bg-gray-100"
                >
                  Sign in
                </a>
                <a
                  href="/sign-up"
                  className="block py-2 px-4 hover:bg-gray-100"
                >
                  Sign up
                </a>
              </>
            )}

            <SheetClose className="hidden sm:block">Close</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
