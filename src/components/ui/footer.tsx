import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

/**
 * Reusable website footer for GreenBasket.
 *
 * Displays copyright information, links, and basic navigation.
 * Keeps branding consistent with the grocery marketplace theme.
 */
export function Footer() {
  return (
    <footer className="border-t border-border/80 bg-white text-foreground">
      <div className="gb-container py-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <BrandLogo imageClassName="h-12 w-auto object-contain" />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Fresh everyday groceries, thoughtfully organized for simple local
              delivery and secure checkout.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-muted-foreground"
          >
            <Link
              href="/"
              className="whitespace-nowrap transition-colors hover:text-primary"
              aria-label="Home"
            >
              Home
            </Link>
            <Link
              href="/shop"
              className="whitespace-nowrap transition-colors hover:text-primary"
              aria-label="Shop"
            >
              Shop
            </Link>
            <Link
              href="/cart"
              className="whitespace-nowrap transition-colors hover:text-primary"
            >
              Cart
            </Link>
            <Link
              href="/account/orders"
              className="whitespace-nowrap transition-colors hover:text-primary"
            >
              Orders
            </Link>
            <Link
              href="/ai-assistant"
              className="whitespace-nowrap transition-colors hover:text-primary"
            >
              AI Assistant
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>2026 GreenBasket · Online Grocery Marketplace</p>
          <p>Fresh produce &amp; pantry essentials delivered with care.</p>
        </div>
      </div>
    </footer>
  );
}
