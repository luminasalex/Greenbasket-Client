import * as React from "react";
import { HeroSlider } from "@/components/homepage/hero-slider";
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
        {/* Hero Slider */}
        <HeroSlider />

        {/* Shop */}
        <ShopSection />

        {/* Featured Products */}
        <FeaturedProducts />

        {/* Special Offers */}
        <SpecialOffers />

        {/* Why Choose Us */}
        <WhyChooseUs />

        {/* Categories */}
        {/* <CategoriesSection /> */}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
