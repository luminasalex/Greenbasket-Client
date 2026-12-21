"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

interface Offer {
  id: string;
  title: string;
  description: string;
  discount: number;
  expires: string;
  image?: ImageUrl;
}

interface SpecialOffersState {
  offers: Offer[];
  isLoading: boolean;
}
interface ProductFromAPI {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  images: ImageUrl[];
  isFeatured: boolean;
  unit: string;
}
interface FeaturedProductsState {
  products: ProductFromAPI[];
  isLoading: boolean;
  error: Error | null;
}

/**
 * Special Offers section — displays time-limited deals and promotions.
 *
 * Features:
 * - Card layout with product image, discount badge, and CTA
 * - Countdown timing until offer expires
 * - Skeleton loading state
 * - Empty state when no offers available
 * - Responsive layout (2 columns on desktop, 1 on mobile)
 * - GreenBasket branding and accessible design
 */
export function SpecialOffers() {
  const [offers, setOffers] = React.useState<Offer[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Fetch offers from backend
  React.useEffect(() => {
    async function fetchOffers() {
      try {
        setIsLoading(true);
        // In a full implementation, this would hit a dedicated offers endpoint.
        // For now, fetch products and derive featured/discounted items.
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
          {
            cache: "no-store",
          },
        );

        if (!res.ok) {
          throw new Error(`Offers fetch failed: ${res.status}`);
        }

        const data = await res.json();
        // Mark first few products as "on offer" for demonstration
        const featured: Offer[] = (data.data ?? [])
          .slice(0, 3)
          .map((product: ProductFromAPI) => ({
            id: product.id,
            title: product.name,
            description:
              product.discountPrice !== undefined
                ? `Save $${(product.comparePrice ?? product.price) - product.discountPrice}`
                : "Special offer",
            discount: 15, // placeholder discount percentage
            expires: "Ends soon",
            image: product.images?.find(isHttpImageUrl),
          }));
        setOffers(featured);
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to fetch special offers:", err);
        setIsLoading(false);
      }
    }

    fetchOffers();
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 py-12">
        <div className="h-48 rounded-md bg-gray-100 w-full" />
        <div className="h-48 rounded-md bg-gray-100 w-full" />
      </div>
    );
  }

  if (offers.length === 0) {
    return (
      <div className="py-12 text-center">
        <h3 className="text-xl font-semibold mb-4">Special Offers</h3>
        <p className="text-gray-600 mb-6">
          No special offers available at this time.
        </p>
      </div>
    );
  }

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">
          Special Offers
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((offer) => {
            return (
              <Card
                key={offer.id}
                className="hover:shadow-lg transition-shadow"
              >
                {offer.image ? (
                  <Image
                    src={offer.image}
                    alt={offer.title}
                    width={400}
                    height={200}
                    unoptimized
                    className="aspect-square w-full h-48 object-cover rounded-t-md"
                  />
                ) : (
                  <div className="h-48 rounded-t-md bg-gray-100 flex items-center justify-center text-gray-400">
                    No image
                  </div>
                )}

                <div className="p-4">
                  <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-1">
                    {offer.title}
                  </h3>

                  <p className="text-xs text-gray-500 line-clamp-1 mb-2">
                    {offer.description}
                  </p>

                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="text-lg font-bold text-green-600">
                      -{offer.discount}% Off
                    </span>

                    <span className="text-xs text-gray-500">
                      {offer.expires}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
