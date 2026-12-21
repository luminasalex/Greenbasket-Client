import * as React from "react"
import { useParams, usePathname, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/useAuth"

interface Product {
  id: string
  name: string
  slug: string
  price: number
  comparePrice?: number
  discountPrice?: number
  stock: number
  images: string[]
  isFeatured: boolean
  unit: string
  category?: {
    name: string
    slug: string
  }
}

interface ShopQuery {
  category?: string
  sortBy?: "price-low" | "price-high" | "name" | "newest"
  page?: string
}

interface ShopData {
  products: Product[]
  categories: string[]
  total: number}
interface ShopState {
  products: Product[]
  categories: string[]
  selectedCategory: string
  sortBy: "price-low" | "price-high" | "name" | "newest"
  page: number
  total: number
  isLoading: boolean
  error: Error | null}

function useShop(query: ShopQuery): ShopState {
  const [state, setState] = useState<ShopState>({
    products: [],
    categories: [],
    selectedCategory: "",
    sortBy: "price-low",
    page: 1,
    total: 0,
    isLoading: true,
    error: null,
  })

  useEffect(() => {
    async function loadProducts() {
      setState({ ...state, isLoading: true, error: null })
      try {
        const baseUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/products`
        const params = new URLSearchParams()
        if (query.category) params.append("category", query.category)
        if (query.sortBy) params.append("sortBy", query.sortBy)
        params.append("page", String(query.page ?? 1))

        const res = await fetch(`${baseUrl}?${params.toString()}`, {
          cache: "no-store",
        })

        if (!res.ok) {
          throw new Error(`Products fetch failed: ${res.status}`)
        }

        const data: ShopData = await res.json()
        setState({
          products: data.products ?? [],
          categories: data.categories ?? [],
          selectedCategory: query.category || "",
          sortBy: query.sortBy || "price-low",
          page: (query.page ?? "1").length > 0 ? Number(query.page) : 1,
          total: data.total ?? 0,
          isLoading: false,
          error: null,
        })
      } catch (err) {
        console.error("Failed to fetch shop products:", err)
        setState({
          ...state,
          isLoading: false,
          error:
            err instanceof Error ? err : new Error("Unknown error fetching products"),
        })
      }
    }

    loadProducts()
  }, [query.category, query.sortBy, query.page])

  return state
}

export default function ShopPage() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Parse query params from URL
  const category = searchParams.get("category") as string | undefined
  const sortBy = (searchParams.get("sortBy") as
    | "price-low"
    | "price-high"
    | "name"
    | "newest") || "price-low"
  const page = searchParams.get("page") || "1"

  const query = {
    category,
    sortBy,
    page,
  }

  const {
    products,
    categories,
    selectedCategory,
    sortBy: currentSort,
    page: currentPage,
    total,
    isLoading,
    error,
  } = useShop(query)

  // Category filter change — update URL, keep page=1
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value
    const newSearch = new URLSearchParams()
    if (selected) newSearch.set("category", selected)
    else newSearch.delete("category")
    newSearch.set("page", "1") // reset to first page
    // Preserve sortBy
    if (currentSort) newSearch.set("sortBy", currentSort)
    window.location.pathname + "?" + newSearch.toString()
  }

  // Sort change — update URL, keep page=1
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value
    const newSearch = new URLSearchParams()
    newSearch.set("sortBy", selected)
    newSearch.set("page", "1") // reset to first page
    window.location.pathname + "?" + newSearch.toString()
  }

  // Page change — update URL, preserve filters
  const handlePageChange = (newPage: number) => {
    const newSearch = new URLSearchParams()
    if (category) newSearch.set("category", category)
    if (currentSort) newSearch.set("sortBy", currentSort)
    newSearch.set("page", String(newPage))
    window.location.pathname + "?" + newSearch.toString()
  }

  if (isLoading) {
    return (
      <div className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-48 col-span-1 sm:col-span-2 col-span-2" />
            <Skeleton className="h-48 col-span-2 sm:col-span-2 col-span-2" />
            <Skeleton className="h-48 col-span-3 sm:col-span-3 col-span-3" />
            <Skeleton className="h-48 col-span-3 sm:col-span-3 col-span-3" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>
        <p className="text-gray-600 mb-6">Unable to load products at this time.</p>
        <Button onClick={() => window.location.reload()} variant="outline">
          Retry
        </Button>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="py-12 text-center">
        <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>
        <p className="text-gray-600 mb-6">
          No products found. Try adjusting your filters.
        </p>
      </div>
    )
  }

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>

        {/* Filters Section */}
        <div className="mb-8 rounded-2xl border border-gray-100 p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                onChange={handleCategoryChange}
                value={selectedCategory}
                className="w-full py-2 px-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option
                    key={cat}
                    value={cat}
                    selected={selectedCategory === cat}
                  >
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sort by
              </label>
              <select
                onChange={handleSortChange}
                value={currentSort}
                className="w-full py-2 px-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A-Z</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const displayPrice =
              product.discountPrice
                ? `$${product.discountPrice.toFixed(2)} ${
                    product.comparePrice
                      ? `$${product.comparePrice.toFixed(2)}`
                      : ""
                  }`
                : `$${product.price.toFixed(2)}`

            return (
              <Card key={product.id} className="hover:shadow-lg transition-shadow">
                {product.images && product.images.length > 0 ? (
                  <Image
                    src={product.images[0] || "/placeholder-product.svg"}
                    alt={product.name}
                    width={400}
                    height={250}
                    className="aspect-square w-full h-48 object-cover rounded-t-md"
                  />
                ) : (
                  <div
                    className="aspect-square w-full h-48 bg-gray-200 rounded-t-md flex items-center justify-center text-gray-400"
                  >
                    No image
                  </div>
                )}

                <div className="p-4">
                  <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-2">
                    {product.name}
                  </h3>

                  <p className="text-sm text-gray-500 line-clamp-1">
                    {product.unit}
                  </p>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-lg font-bold text-green-600">
                      {displayPrice}
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 py-2 text-sm">
                      Quick View
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Pagination */}
        {total > 0 && (
          <div className="mt-8 flex justify-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1}
            >
              Prev
            </Button>
            <span className="text-gray-600">
              Page {currentPage} of {Math.ceil(total / 12)}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}