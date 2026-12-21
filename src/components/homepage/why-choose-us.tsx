"use client"

import * as React from "react"
import { motion } from "framer-motion"

/**
 * Why Choose Us section — highlights the value proposition and trust factors.
 *
 * Features:
 * - Three reasons with icons and descriptions
 * - Framer Motion section entrance animation
 * - Subtle hover scaling on reason cards
 * - Responsive grid (1 column mobile, 3 columns desktop)
 * - Accessible with proper heading structure
 * - Prefers-reduced-motion support
 */
export function WhyChooseUs() {
  const reasons = [
    {
      id: 1,
      title: "Freshness Guaranteed",
      description:
        "Every product is hand-selected and delivered within 24 hours of harvest.",
      icon: "🛒",
    },
    {
      id: 2,
      title: "Wide Selection",
      description:
        "Over 5,000 products across fresh, packaged, and household categories.",
      icon: "📦",
    },
    {
      id: 3,
      title: "Trusted Partners",
      description:
        "We work only with certified farmers and verified suppliers.",
      icon: "✅",
    },
  ]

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
  const sectionVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }

  const cardVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0, x: -20 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.5 } },
      }

  return (
    <section
      className="py-12 bg-gray-50"
      style={{ transitionProperty: "background-color", transitionDuration: "0.3s" }}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-green-600 mb-4">
            Why Choose GreenBasket?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            We're committed to providing the freshest groceries and finest
            service for your family's table.
          </p>
        </div>

        {/* Section entrance animation */}
        <motion.div
          variants={sectionVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col md:flex-row items-center gap-8"
          style={{
            transitionProperty: "opacity, transform",
            transitionDuration: reducedMotion ? "0ms" : "0.8s",
          }}
        >
          {/* Title text */}
          <motion.h2
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            className="text-3xl font-bold text-green-600"
          >
            Why Choose GreenBasket?
          </motion.h2>

          <motion.p
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
            className="text-gray-600 max-w-2xl mx-auto"
          >
            We're committed to providing the freshest groceries and finest
            service for your family's table.
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {reasons.map((reason) => (
            <motion.div
              key={reason.id}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              className={`bg-white rounded-2xl p-6 border border-gray-100 hover:border-green-200 transition-colors ${
                reducedMotion ? "" : "group"
              }`}
              style={{
                transitionProperty: "transform, opacity, border-color",
                transitionDuration: reducedMotion ? "0ms" : "0.3s",
              }}
            >
              <div className="text-4xl mb-3">{reason.icon}</div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {reason.title}
              </h3>

              <p className="text-gray-600 text-sm line-clamp-2">
                {reason.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}