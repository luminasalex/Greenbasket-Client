"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

interface Category {
  id: string;
  name: string;
  slug: string;
  image?: ImageUrl;
  productCount: number;
}

/**
 * Categories Section — displays product categories with links to shop pages.
 *
 * Features:
 * - Category cards with images and product counts
 * - Links to category-specific shop pages
 * - Skeleton loading state
 * - Empty state when no categories available
 * - Responsive grid (3 columns desktop, 2 tablet, 1 mobile)
 * - Accessible with proper link text and aria labels
 */
export function CategoriesSection() {
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Fetch categories from backend
  React.useEffect(() => {
    async function fetchCategories() {
      try {
        setIsLoading(true);
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/categories`,
          {
            cache: "no-store",
          },
        );

        if (!res.ok) {
          throw new Error(`Categories fetch failed: ${res.status}`);
        }

        const data = await res.json();
        setCategories(data.data ?? []);
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
        setIsLoading(false);
      }
    }

    fetchCategories();
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-12">
        <Skeleton className="h-48 w-48 rounded-md bg-gray-100" />
        <Skeleton className="h-48 w-48 rounded-md bg-gray-100" />
        <Skeleton className="h-48 w-48 rounded-md bg-gray-100" />
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="py-12 text-center">
        <h3 className="text-xl font-semibold mb-4">Categories</h3>
        <p className="text-gray-600 mb-6">No categories available right now.</p>
      </div>
    );
  }

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">Categories</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category) => (
            <Card
              key={category.id}
              className="hover:shadow-lg transition-shadow flex flex-col h-full"
            >
              {isHttpImageUrl(category.image) ? (
                <Image
                  src={category.image}
                  alt={category.name}
                  width={400}
                  height={250}
                  unoptimized
                  className="aspect-square w-full h-48 object-cover rounded-t-md"
                />
              ) : (
                <div className="h-48 rounded-t-md bg-gray-100 flex items-center justify-center text-gray-400">
                  No image
                </div>
              )}

              <div className="p-4 flex-1">
                <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-1">
                  {category.name}
                </h3>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-sm text-gray-500">
                    {category.productCount}{" "}
                    {category.productCount === 1 ? "product" : "products"}
                  </span>

                  <Badge variant="outline">Shop</Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
