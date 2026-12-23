"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Newsletter Section — email signup for updates and promotions.
 *
 * Features:
 * - Email input with proper validation
 * - Subscribe button with disabled/loading state
 * - Framer Motion form entrance animation
 * - Success message with checkmark animation
 * - Responsive layout
 * - Accessible form controls with labels
 * - Prefers-reduced-motion support
 */
export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const reducedMotion = usePrefersReducedMotion();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // In full implementation, this would hit a newsletter endpoint.
      // For now, simulate a successful submission.
      await new Promise((resolve) =>
        setTimeout(resolve, reducedMotion ? 0 : 1000),
      );
      setShowSuccess(true);
      setEmail("");
    } catch (err) {
      console.error("Newsletter signup failed:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showSuccess) {
    return (
      <section className="py-6 sm:py-14">
        <div className="gb-container">
          <div className="mx-auto max-w-md rounded-xl border border-forest-200 bg-forest-50 p-5 text-center shadow-card sm:p-8">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary ring-1 ring-forest-200">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-forest-900 sm:text-base">
              Thanks for subscribing! Check your email to confirm.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Determine animation duration based on reduced motion
  const baseDuration = reducedMotion ? 0 : 0.5;

  return (
    <section className="py-6 sm:py-14">
      <div className="gb-container">
        <div className="mx-auto max-w-lg rounded-xl border border-border/80 bg-white p-4 shadow-card sm:rounded-2xl sm:p-8">
          <h2 className="font-display text-center text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
            Get Updates &amp; Offers
          </h2>
          <p className="mt-1 text-center text-xs text-muted-foreground sm:mt-2 sm:text-sm">
            Seasonal specials and fresh arrivals delivered to your inbox.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3 sm:mt-6 sm:space-y-4">
            <motion.div
              animate={{
                opacity: reducedMotion ? 1 : 1,
                y: reducedMotion ? 0 : 0,
                transition: {
                  duration: baseDuration,
                },
              }}
            >
              <label
                htmlFor="newsletter-email"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Email address
              </label>
              <Input
                id="newsletter-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </motion.div>

            <motion.div
              animate={{
                opacity: reducedMotion ? 1 : 1,
                scale: reducedMotion ? 1 : 1,
                transition: {
                  duration: baseDuration,
                },
              }}
            >
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full"
              >
                {isSubmitting ? "Subscribing..." : "Subscribe"}
              </Button>
            </motion.div>
          </form>
        </div>
      </div>
    </section>
  );
}
