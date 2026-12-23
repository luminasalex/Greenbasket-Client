"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Why Choose Us section — highlights the value proposition and trust factors.
 *
 * Features:
 * - Four reasons with icons and descriptions
 * - Framer Motion section entrance animation
 * - Subtle hover scaling on reason cards
 * - Responsive grid (1 column mobile, 4 columns desktop)
 * - Accessible with proper heading structure
 * - Prefers-reduced-motion support
 */
export function WhyChooseUs() {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion ?? false;

  const reasons = [
    {
      id: 1,
      title: "Fresh and Quality Products",
      description: "Browse grocery products selected for everyday shopping.",
      icon: "🛒",
    },
    {
      id: 2,
      title: "Affordable Prices",
      description: "Compare prices and find offers across available products.",
      icon: "৳",
    },
    {
      id: 3,
      title: "Fast Home Delivery",
      description: "Choose a delivery address when placing your grocery order.",
      icon: "🚚",
    },
    {
      id: 4,
      title: "Secure Payment System",
      description: "Choose online payment or cash on delivery at checkout.",
      icon: "🔒",
    },
  ];

  const baseDuration = reducedMotion ? 0 : 0.5;

  return (
    <section
      className="py-12 bg-gray-50"
      style={{
        transitionProperty: "background-color",
        transitionDuration: "0.3s",
      }}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-green-600 mb-4">
            Why Choose GreenBasket?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            We&apos;re committed to providing the freshest groceries and finest
            service for your family&apos;s table.
          </p>
        </div>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: baseDuration }}
        >
          {reasons.map((reason) => (
            <motion.div
              key={reason.id}
              whileHover={reducedMotion ? undefined : { scale: 1.02 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className={`bg-white rounded-2xl p-6 border border-gray-100 hover:border-green-200 transition-colors ${
                reducedMotion ? "" : "group"
              }`}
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
        </motion.div>
      </div>
    </section>
  );
}
