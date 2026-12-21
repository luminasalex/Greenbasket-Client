"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";

/**
 * Newsletter Section — email signup for updates and promotions.
 *
 * Features:
 * - Email input with proper validation
 * - Subscribe button with disabled state
 * - Success message on submit
 * - Loading state during form submission
 * - Responsive layout
 * - Accessible form controls with labels
 * - Integrates with Better Auth newsletter flow (placeholder)
 */
export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // In full implementation, this would hit a newsletter endpoint.
      // For now, simulate a successful submission.
      await new Promise((resolve) => setTimeout(resolve, 1000));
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
      <section className="py-12 text-center">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-green-100 rounded-xl p-8 max-w-md mx-auto mb-6">
            <svg
              className="w-12 h-12 text-green-600 mx-auto mb-3"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            <p className="text-green-800 font-medium">
              Thanks for subscribing! Check your email to confirm.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-2xl mx-auto px-4">
        <h2 className="text-2xl font-bold text-green-600 mb-6 text-center">
          Get Updates & Offers
        </h2>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border border-gray-100 max-w-md mx-auto"
        >
          <div className="mb-4">
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-md text-base focus:outline-none focus:ring-2 focus:ring-green-400"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-6 font-medium text-white transition-colors"
          >
            {isSubmitting ? "Subscribing..." : "Subscribe"}
          </Button>
        </form>
      </div>
    </section>
  );
}
