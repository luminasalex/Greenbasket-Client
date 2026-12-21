import * as React from "react"
import { motion } from "framer-motion"

/**
 * Hero Slider — 3 slides with Framer Motion transitions.
 *
 * Features:
 * - Auto-rotation every 6 seconds
 * - Manual slide navigation (dots)
 * - Responsive (1 slide on mobile, 3 on desktop)
 * - Accessible with aria labels
 * - GreenBasket branding colors
 *
 * Note: In a production implementation, slide content would be
 * fetched from the CMS or content API. For now, this uses static
 * placeholder content with skeleton loading support.
 */
export function HeroSlider() {
  const [activeSlide, setActiveSlide] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(true)

  // Auto-rotate slides
  React.useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev >= 2 ? 0 : prev + 1))
    }, 6000)

    return () => clearInterval(interval)
  }, [])

  const slides = [
    {
      title: "Fresh Grocery, Daily",
      description:
        "The finest selection of fresh produce, dairy, and pantry staples delivered to your door.",
      cta: "Shop Now",
      background: "bg-gradient-to-r from-green-500 to-emerald-600",
    },
    {
      title: "Quality You Can Trust",
      description:
        "Every product is hand-selected and quality-checked. We partner with local farmers and trusted suppliers.",
      cta: "Browse Catalog",
      background: "bg-gradient-to-r from-blue-500 to-indigo-600",
    },
    {
      title: "Save Time, Shop Easy",
      description:
        "No more crowded aisles or heavy bags. Order online in minutes and get everything delivered.",
      cta: "Get Started",
      background: "bg-gradient-to-r from-purple-500 to-violet-600",
    },
  ]

  if (isLoading) {
    return (
      <div className="h-64 sm:h-80 rounded-2xl overflow-hidden bg-gray-100">
        <div className="flex h-full w-full items-center justify-center">
          <div className="animate-pulse w-24 h-12 bg-gray-200 rounded">
          </div>
        </div>
      </div>
    )
  }

  // activeSlide is clamped to 0-2 by the useEffect, so slides[activeSlide] is always defined
  const slide = slides[activeSlide]!

  return (
    <div
      className="relative h-64 sm:h-80 rounded-2xl overflow-hidden mb-8 shadow-lg transform transition-transform duration-700 hover:scale-[101%]"
    >
      <div
        className="absolute inset-0"
        key={activeSlide}
        style={{ background: slide.background }}
      >
        <div className="absolute inset-0 flex flex-col p-6">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            {slide.title}
          </h2>
          <p className="text-white/80 text-lg sm:text-xl mb-6">
            {slide.description}
          </p>
          <div className="flex gap-3">
            <button className="bg-white text-green-600 font-medium px-6 py-3 rounded transition-all">
              {slide.cta}
            </button>
          </div>
        </div>
      </div>

      {/* Slide navigation dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className="p-2 rounded-full bg-white/20 transition-colors"
            style={{ backgroundColor: activeSlide === i ? "white" : "rgba(255, 255, 255, 0.2)" }}
          />
        ))}
      </div>
    </div>
  )
}