import { BrandLogo } from "@/components/ui/brand-logo";

/**
 * Reusable website footer for GreenBasket.
 *
 * Displays copyright information, links, and basic navigation.
 * Keeps branding consistent with the grocery marketplace theme.
 */
export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white py-8 text-gray-700">
      <div className="container mx-auto px-4 text-center">
        <div className="mb-4">
          <BrandLogo imageClassName="mx-auto h-20 w-auto object-contain" />
          <span className="text-base">Online Grocery Marketplace</span>
        </div>

        <p className="text-sm">2026 GreenBasket — Online Grocery Marketplace</p>

        <div className="mt-6 flex justify-center gap-6">
          <a
            href="/"
            className="text-gray-500 hover:text-green-700 transition-colors"
            aria-label="Home"
          >
            Home
          </a>
          <a
            href="/shop"
            className="text-gray-500 hover:text-green-700 transition-colors"
            aria-label="Shop"
          >
            Shop
          </a>
        </div>

        <div className="mt-4 text-xs text-gray-500">
          {/* Privacy link, Terms link etc. can be added here */}
        </div>
      </div>
    </footer>
  );
}
