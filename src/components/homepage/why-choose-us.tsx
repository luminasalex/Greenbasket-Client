import * as React from "react"
import { StatsCard } from "@/components/dashboard/stats-card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/use-toast"

/**
 * Why Choose Us section — highlights the value proposition and trust factors.
 *
 * Features:
 * - Three trust badges/reasons with icons/descriptions
 * - Stats cards for key metrics (countries, customers, delivery)
 * - GreenBasket branding and visual hierarchy
 * - Responsive grid (1 column mobile, 3 columns desktop)
 * - Accessible with proper heading structure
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

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-green-600 mb-4">
            Why Choose GreenBasket?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            We're committed to providing the freshest groceries and finest service
            for your family's table.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {reasons.map((reason) => (
            <div
              key={reason.id}
              className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-green-200 transition-colors"
            >
              <div className="text-4xl mb-3">{reason.icon}</div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {reason.title}
              </h3>

              <p className="text-gray-600 text-sm line-clamp-2">
                {reason.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}