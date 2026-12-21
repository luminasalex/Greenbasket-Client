import * as React from "react"
import { HeroSlider } from "@/components/homepage/hero-slider"
import { FeaturedProducts } from "@/components/homepage/featured-products"
import { SpecialOffers } from "@/components/homepage/special-offers"
import { WhyChooseUs } from "@/components/homepage/why-choose-us"
import { CategoriesSection } from "@/components/homepage/categories-section"
import { NewsletterSection } from "@/components/homepage/newsletter-section"
import { Navbar } from "@/components/ui/navbar"
import { Footer } from "@/components/ui/footer"

export default function HomePage() {
  return (
    <main className="flex flex-col min-h-screen">
      {/* Navbar */}
      <Navbar />

      {/* Hero Slider */}
      <HeroSlider />

      {/* Featured Products */}
      <FeaturedProducts />

      {/* Special Offers */}
      <SpecialOffers />

      {/* Why Choose Us */}
      <WhyChooseUs />

      {/* Categories */}
      <CategoriesSection />

      {/* Newsletter */}
      <NewsletterSection />

      {/* Footer */}
      <Footer />
    </main>
  )
}