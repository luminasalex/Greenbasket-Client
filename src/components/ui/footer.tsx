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
      <div className="gb-container py-6 pb-20 md:py-11">
        {/* Mobile compact layout (< md) */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between md:hidden">
          <div className="space-y-2">
            <BrandLogo imageClassName="h-9 w-auto object-contain" />
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              Fresh everyday groceries, thoughtfully organized for simple local
              delivery and secure checkout.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground"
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

        {/* Desktop multi-column footer (md+) */}
        <div className="hidden md:grid md:grid-cols-12 md:gap-8">
          <div className="space-y-3 md:col-span-5">
            <BrandLogo imageClassName="h-11 w-auto object-contain" />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Fresh everyday groceries, thoughtfully organized for reliable local
              delivery, transparent pricing, and secure checkout.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
              Marketplace
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="transition-colors hover:text-primary">
                  Browse All Groceries
                </Link>
              </li>
              <li>
                <Link href="/ai-assistant" className="transition-colors hover:text-primary">
                  Smart AI Assistant
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
              Your Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/cart" className="transition-colors hover:text-primary">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link href="/account/orders" className="transition-colors hover:text-primary">
                  Order History
                </Link>
              </li>
              <li>
                <Link href="/account/addresses" className="transition-colors hover:text-primary">
                  Saved Addresses
                </Link>
              </li>
              <li>
                <Link href="/account/profile" className="transition-colors hover:text-primary">
                  Profile Settings
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
              Shopping Promise
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Cash on Delivery &amp; Online Payment</li>
              <li>Freshness Verified Daily</li>
              <li>Fast Local Doorstep Delivery</li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-1 border-t border-border/70 pt-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:mt-8 md:gap-2 md:pt-5 md:text-xs">
          <p>2026 GreenBasket · Online Grocery Marketplace</p>
          <p>Fresh produce &amp; pantry essentials delivered with care.</p>
        </div>
      </div>
    </footer>
  );
}
