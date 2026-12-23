import * as React from "react";
import { HeroSlider } from "@/components/homepage/hero-slider";
import { PromoHighlights } from "@/components/homepage/promo-highlights";
import { FeaturedProducts } from "@/components/homepage/featured-products";
import { SpecialOffers } from "@/components/homepage/special-offers";
import { WhyChooseUs } from "@/components/homepage/why-choose-us";
import { CategoriesSection } from "@/components/homepage/categories-section";
import { ShopSection } from "@/components/homepage/shop-section";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Navbar */}
      <Navbar />

      <main className="flex-1">
        {/* Hero Showcase & Banner Slider */}
        <HeroSlider />

        {/* Compact Category Strip */}
        <CategoriesSection />

        {/* 3-Column Store Promo & Trust Highlights */}
        <PromoHighlights />

        {/* Featured Products */}
        <FeaturedProducts />

        {/* Special Offers */}
        <SpecialOffers />

        {/* Shop Catalog Preview */}
        <ShopSection />

        {/* Why Choose Us */}
        <WhyChooseUs />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
