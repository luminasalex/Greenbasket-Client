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
    <section id="why-choose-us" className="scroll-mt-28 border-y border-border/70 bg-white py-7 md:py-11">
      <div className="gb-container">
        <div className="mx-auto mb-5 max-w-2xl text-center md:mb-8">
          <h2 className="font-display text-lg font-semibold tracking-tight text-foreground md:text-2xl">
            Why Choose GreenBasket?
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground md:mt-2 md:text-sm">
            We&apos;re committed to providing the freshest groceries and finest
            service for your family&apos;s table.
          </p>
        </div>

        <motion.div
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: baseDuration }}
        >
          {reasons.map((reason) => (
            <motion.div
              key={reason.id}
              whileHover={reducedMotion ? undefined : { y: -2 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              className={`rounded-lg border border-border/80 bg-background/60 p-3 transition-all hover:border-forest-300/80 hover:bg-white hover:shadow-card sm:rounded-xl md:p-5 ${
                reducedMotion ? "" : "group"
              }`}
            >
              <div className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-forest-50 text-forest-800 ring-1 ring-forest-200/70 transition-colors group-hover:bg-primary group-hover:text-primary-foreground md:mb-3.5 md:h-10 md:w-10 md:rounded-xl">
                {renderIcon(reason.id)}
              </div>

              <h3 className="text-xs font-semibold leading-snug text-foreground md:text-sm">
                {reason.title}
              </h3>

              <p className="mt-1 text-[11px] leading-snug text-muted-foreground md:mt-1.5 md:text-xs md:leading-relaxed">
                {reason.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
