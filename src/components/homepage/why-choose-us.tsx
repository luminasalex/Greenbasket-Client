"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, ShoppingBasket, Tag, Truck } from "lucide-react";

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

  const renderIcon = (id: number) => {
    switch (id) {
      case 1:
        return <ShoppingBasket className="h-5 w-5" aria-hidden="true" />;
      case 2:
        return <Tag className="h-5 w-5" aria-hidden="true" />;
      case 3:
        return <Truck className="h-5 w-5" aria-hidden="true" />;
      default:
        return <ShieldCheck className="h-5 w-5" aria-hidden="true" />;
    }
  };

  return (
    <section className="border-y border-border/70 bg-white py-14 sm:py-16">
      <div className="gb-container">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Why Choose GreenBasket?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            We&apos;re committed to providing the freshest groceries and finest
            service for your family&apos;s table.
          </p>
        </div>

        <motion.div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: baseDuration }}
        >
          {reasons.map((reason) => (
            <motion.div
              key={reason.id}
              whileHover={reducedMotion ? undefined : { y: -2 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className={`rounded-xl border border-border/80 bg-background/60 p-6 transition-all hover:border-forest-200 hover:bg-white hover:shadow-card ${
                reducedMotion ? "" : "group"
              }`}
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest-800 ring-1 ring-forest-200/70 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                {renderIcon(reason.id)}
              </div>

              <h3 className="text-base font-semibold leading-snug text-foreground">
                {reason.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {reason.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
