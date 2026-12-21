import * as React from "react";
import { Menu } from "lucide-react";

/**
 * Reusable website footer for GreenBasket.
 *
 * Displays copyright information, links, and basic navigation.
 * Keeps branding consistent with the grocery marketplace theme.
 */
export function Footer() {
  return (
    <footer className="bg-gray-800 text-gray-300 py-8">
      <div className="container mx-auto px-4 text-center">
        <div className="mb-4">
          <span className="text-xl font-bold text-green-500">GreenBasket</span>
          <span className="text-base ml-1">Marketplace</span>
        </div>

        <p className="text-sm">2026 GreenBasket — Online Grocery Marketplace</p>

        <div className="mt-6 flex justify-center gap-6">
          <a
            href="/"
            className="text-gray-400 hover:text-green-300 transition-colors"
            aria-label="Home"
          >
            Home
          </a>
          <a
            href="/shop"
            className="text-gray-400 hover:text-green-300 transition-colors"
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
