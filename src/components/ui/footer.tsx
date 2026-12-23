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
      <div className="gb-container py-6 pb-20 md:py-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between md:gap-8">
          <div className="space-y-2 md:space-y-3">
            <BrandLogo imageClassName="h-9 w-auto object-contain md:h-12" />
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground md:text-sm">
              Fresh everyday groceries, thoughtfully organized for simple local
              delivery and secure checkout.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground md:gap-x-6 md:gap-y-3 md:text-sm"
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

        <div className="mt-5 flex flex-col gap-1 border-t border-border/70 pt-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:mt-8 md:gap-2 md:pt-6 md:text-xs">
          <p>2026 GreenBasket · Online Grocery Marketplace</p>
          <p>Fresh produce &amp; pantry essentials delivered with care.</p>
        </div>
      </div>
    </footer>
  );
}
