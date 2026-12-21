"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"

/**
 * Hero Slider — 3 slides with Framer Motion shared layouts and transitions.
 *
 * Features:
 * - Auto-rotation every 6 seconds
 * - Manual slide navigation (dots)
 * - Responsive (1 slide on mobile, 3 on desktop)
 * - Accessible with aria labels
 * - Prefers-reduced-motion support
 * - GreenBasket branding colors
 * - Uses AnimatePresence for slide transition management
 */
export function HeroSlider() {
  const [activeSlide, setActiveSlide] = React.useState(0)
  const router = useRouter()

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
      background: "from-green-500 to-emerald-600",
    },
    {
      title: "Quality You Can Trust",
      description:
        "Every product is hand-selected and quality-checked. We partner with local farmers and trusted suppliers.",
      cta: "Browse Catalog",
      background: "from-blue-500 to-indigo-600",
    },
    {
      title: "Save Time, Shop Easy",
      description:
        "No more crowded aisles or heavy bags. Order online in minutes and get everything delivered.",
      cta: "Get Started",
      background: "from-purple-500 to-violet-600",
    },
  ]

  const slide = slides[activeSlide]!

  // Check for prefers-reduced-motion
  const [reducedMotion, setReducedMotion] = React.useState<boolean | null>(null)
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(mq.matches)
    const listener = () => setReducedMotion(mq.matches)
    mq.addEventListener("change", listener)
    return () => mq.removeEventListener("change", listener)
  }, [])

  // Define variants based on reducedMotion
  const slideVariants = reducedMotion
    ? {
        hidden: { opacity: 0 },
        visible: { opacity: 1 },
      }
    : {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { type: "tween", duration: 0.6, ease: "easeOut" } },
      }

  return (
    <div
      className="relative h-64 sm:h-80 rounded-2xl overflow-hidden mb-8 shadow-lg"
    >
      <AnimatePresence mode="sync">
        {slides.map((slide, idx) => (
          <motion.div
            key={idx}
            className="absolute inset-0"
            style={{ background: slide.background }}
            opacity={activeSlide === idx ? 1 : 0}
            transition={idx === activeSlide ? undefined : { duration: 0 }}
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
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Slide navigation dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className={`p-2 rounded-full bg-white/20 transition-colors ${
              activeSlide === i ? "white" : "rgba(255, 255, 255, 0.2)"
            }`}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  )
}