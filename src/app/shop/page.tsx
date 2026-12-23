"use client";

import * as React from "react";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { Search, ShoppingBasket } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import {
  formatCurrency,
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url";
import { getProductCardPrices } from "@/lib/product-pricing";

interface Product {
  _id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  images: ImageUrl[];
  isFeatured: boolean;
  unit: string;
  categoryId?: string;
  fixedCategorySlug?: string;
  fixedSubcategorySlug?: string;
}

interface Category {
  id: string;
  slug: string;
  name: string;
  subcategories: Array<{ id: string; slug: string; name: string }>;
}

function ShopPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search")?.trim() ?? "";
  const urlFixedCategory = searchParams.get("fixedCategorySlug")?.trim() ?? "";
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [searchInput, setSearchInput] = useState(urlSearch);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [cartAction, setCartAction] = useState<{
    productId: string;
    type: "add" | "buy";
  } | null>(null);
  const requestInFlight = useRef(false);
  const loadMoreTriggered = useRef(false);
  const loadMoreTimer = useRef<number | null>(null);
  const [state, setState] = useState({
    products: [] as Product[],
    categories: [] as Category[],
    selectedCategory: urlFixedCategory,
    selectedSubcategory: "",
    sortBy: "price-low",
    searchQuery: urlSearch,
    availability: "all" as "all" | "in-stock" | "out-of-stock",
    page: 1,
    total: 0,
    totalPages: 0,
    isLoading: true,
    isLoadingMore: false,
    isWaitingForLoadMore: false,
    error: null as Error | null,
  });

  useEffect(() => {
    setSearchInput(urlSearch);
    loadMoreTriggered.current = false;
    setState((prev) => ({
      ...prev,
      searchQuery: urlSearch,
      selectedCategory: urlFixedCategory,
      page: 1,
      products: [],
      isWaitingForLoadMore: false,
    }));
  }, [urlSearch, urlFixedCategory]);

  useEffect(() => {
    const controller = new AbortController();
    requestInFlight.current = true;

    async function loadProducts() {
      const currentPage = state.page;
      setState((prev) => ({
        ...prev,
        isLoading: currentPage === 1,
        isLoadingMore: currentPage > 1,
        error: null,
      }));
      try {
        const params = new URLSearchParams();
        if (state.selectedCategory)
          params.append("fixedCategorySlug", state.selectedCategory);
        if (state.selectedSubcategory)
          params.append("fixedSubcategorySlug", state.selectedSubcategory);
        if (state.sortBy) params.append("sortBy", state.sortBy);
        if (state.searchQuery) params.append("search", state.searchQuery);
        if (state.availability === "in-stock") params.append("minStock", "1");
        if (state.availability === "out-of-stock") params.append("maxStock", "0");
        params.append("page", String(currentPage));
        params.append("limit", "10");

        const [data, categories] = await Promise.all([
          api.get<{
            products: Product[];
            total: number;
            totalPages: number;
          }>(`/api/products?${params.toString()}`, {
            signal: controller.signal,
          }),
          api.get<Category[]>("/api/categories/fixed", { cache: "no-store" }),
        ]);

        setState((prev) => {
          const incoming = data.products ?? [];
          const combined =
            currentPage === 1
              ? incoming
              : [...prev.products, ...incoming].filter(
                  (product, index, products) =>
                    products.findIndex((item) => item._id === product._id) ===
                    index,
                );
          return {
            ...prev,
            products: combined,
            categories: categories ?? [],
            selectedCategory: state.selectedCategory,
            selectedSubcategory: state.selectedSubcategory,
            sortBy: state.sortBy,
            searchQuery: state.searchQuery,
            availability: state.availability,
            page: currentPage,
            total: data.total ?? 0,
            totalPages: data.totalPages ?? 0,
            isLoading: false,
            isLoadingMore: false,
            error: null,
          };
        });
        loadMoreTriggered.current = false;
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch shop products:", err);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isLoadingMore: false,
          error: err instanceof Error ? err : new Error("Unknown error"),
        }));
        loadMoreTriggered.current = false;
      } finally {
        requestInFlight.current = false;
      }
    }

    void loadProducts();
    return () => {
      requestInFlight.current = false;
      controller.abort();
    };
  }, [
    state.selectedCategory,
    state.selectedSubcategory,
    state.sortBy,
    state.searchQuery,
    state.availability,
    state.page,
  ]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || state.isLoading || state.isLoadingMore) return;
    if (state.page >= state.totalPages) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          !requestInFlight.current &&
          !loadMoreTriggered.current
        ) {
          loadMoreTriggered.current = true;
          setState((prev) => ({ ...prev, isWaitingForLoadMore: true }));
          loadMoreTimer.current = window.setTimeout(() => {
            loadMoreTimer.current = null;
            setState((prev) =>
              prev.page < prev.totalPages
                ? { ...prev, isWaitingForLoadMore: false, page: prev.page + 1 }
                : { ...prev, isWaitingForLoadMore: false },
            );
          }, 2000);
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      if (loadMoreTimer.current !== null) {
        window.clearTimeout(loadMoreTimer.current);
        loadMoreTimer.current = null;
      }
    };
  }, [state.isLoading, state.isLoadingMore, state.page, state.totalPages]);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({
      ...prev,
      selectedCategory: e.target.value,
      selectedSubcategory: "",
      page: 1,
      isWaitingForLoadMore: false,
    }));
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({
      ...prev,
      sortBy: e.target.value as "price-low" | "price-high" | "name" | "newest",
      page: 1,
      isWaitingForLoadMore: false,
    }));
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState((prev) => ({
      ...prev,
      searchQuery: searchInput.trim(),
      page: 1,
      isWaitingForLoadMore: false,
    }));
  };

  const handleCartAction = async (product: Product, buyNow: boolean) => {
    if (!isAuthenticated) {
      const callbackUrl = `/product/${encodeURIComponent(product.slug)}`;
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    setCartAction({ productId: product._id, type: buyNow ? "buy" : "add" });
    try {
      await api.post<
        CartMutationResponse,
        { productId: string; quantity: number }
      >("/api/carts", { productId: product._id, quantity: 1 });
      if (buyNow) {
        router.push("/cart");
      } else {
        toast({
          title: "Added to cart",
          description: `${product.name} was added to your cart.`,
        });
      }
    } catch (err) {
      toast({
        title: "Unable to add product",
        description: getApiErrorMessage(err, "Please try again."),
        variant: "destructive",
      });
    } finally {
      setCartAction(null);
    }
  };

  if (state.isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <section className="py-10 sm:py-12">
            <div className="gb-container">
              <div className="mb-8">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                  Shop All Groceries
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Loading available products...
                </p>
              </div>
              <Skeleton className="mb-8 h-28 w-full rounded-xl" />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <section className="py-12">
            <div className="gb-container">
              <div className="mx-auto max-w-lg rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
                <h1 className="font-display text-2xl font-semibold text-foreground">
                  Shop All Groceries
                </h1>
                <p className="mt-2 mb-6 text-sm text-muted-foreground">
                  Unable to load products at this time.
                </p>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                >
                  Retry
                </Button>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (state.products.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <section className="py-12">
            <div className="gb-container">
              <div className="mx-auto max-w-lg rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
                <ShoppingBasket
                  className="mx-auto mb-3 h-9 w-9 text-forest-700/60"
                  aria-hidden="true"
                />
                <h1 className="font-display text-2xl font-semibold text-foreground">
                  No Products Found
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  No products found. Try adjusting your filters.
                </p>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <section className="border-t border-border/70 py-10 sm:py-14">
          <div className="gb-container">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Shop All Groceries
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
                  Showing {state.products.length} of {state.total} products
                </p>
              </div>
            </div>

            <div className="mb-8 rounded-xl border border-border/80 bg-white p-5 shadow-card sm:p-6">
              <form
                onSubmit={handleSearch}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div className="min-w-0">
                  <label
                    htmlFor="shop-search"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Search products
                  </label>
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        id="shop-search"
                        type="search"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        maxLength={200}
                        placeholder="Search groceries..."
                        className="gb-field pl-9"
                      />
                    </div>
                    <Button type="submit" className="h-11 shrink-0 px-4">
                      Search
                    </Button>
                  </div>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-subcategory"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Subcategory
                  </label>
                  <select
                    id="shop-subcategory"
                    value={state.selectedSubcategory}
                    disabled={!state.selectedCategory}
                    onChange={(event) =>
                      setState((prev) => ({
                        ...prev,
                        selectedSubcategory: event.target.value,
                        page: 1,
                        isWaitingForLoadMore: false,
                      }))
                    }
                    className="gb-select"
                  >
                    <option value="">All subcategories</option>
                    {state.categories
                      .find((category) => category.slug === state.selectedCategory)
                      ?.subcategories.map((subcategory) => (
                        <option key={subcategory.id} value={subcategory.slug}>
                          {subcategory.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-category"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Category
                  </label>
                  <select
                    id="shop-category"
                    onChange={handleCategoryChange}
                    value={state.selectedCategory}
                    className="gb-select"
                  >
                    <option value="">All Categories</option>
                    {state.categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-availability"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Availability
                  </label>
                  <select
                    id="shop-availability"
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        availability: e.target.value as
                          | "all"
                          | "in-stock"
                          | "out-of-stock",
                        page: 1,
                        isWaitingForLoadMore: false,
                      }))
                    }
                    value={state.availability}
                    className="gb-select"
                  >
                    <option value="all">All products</option>
                    <option value="in-stock">In stock</option>
                    <option value="out-of-stock">Out of stock</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-sort"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Sort by
                  </label>
                  <select
                    id="shop-sort"
                    onChange={handleSortChange}
                    value={state.sortBy}
                    className="gb-select"
                  >
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="name">Name: A-Z</option>
                    <option value="newest">Newest</option>
                  </select>
                </div>
              </form>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {state.products.map((product) => {
                const imageUrl = Array.isArray(product.images)
                  ? product.images.find(isHttpImageUrl)
                  : undefined;
                const prices = getProductCardPrices(product);
                const categoryName = (product as Product & { fixedCategorySlug?: string })
                  .fixedCategorySlug
                  ? (state.categories.find(
                      (category) =>
                        category.slug ===
                        (product as Product & { fixedCategorySlug?: string })
                          .fixedCategorySlug,
                    )?.name ?? "Uncategorized")
                  : null;

                return (
                  <Card
                    key={product._id}
                    className="group flex flex-col overflow-hidden transition-all hover:border-forest-200 hover:shadow-card-hover"
                  >
                    <Link
                      href={`/product/${encodeURIComponent(product.slug)}`}
                      className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-forest-50/70">
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-forest-700/60">
                            <ShoppingBasket
                              className="h-8 w-8"
                              aria-hidden="true"
                            />
                            <span className="text-xs font-medium">No image</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-4 sm:p-5">
                        <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
                          {product.name}
                        </h2>

                        <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                          {[categoryName, product.unit]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>

                        <p
                          className={`mt-2 text-xs font-semibold tabular-nums ${
                            product.stock > 0
                              ? "text-forest-700"
                              : "text-destructive"
                          }`}
                        >
                          {product.stock > 0
                            ? `${product.stock} in stock`
                            : "Out of stock"}
                        </p>

                        <div className="mt-auto flex items-baseline gap-2 pt-3 tabular-nums">
                          <span className="text-lg font-bold text-primary">
                            {formatCurrency(prices.current)}
                          </span>
                          {prices.regular !== undefined && (
                            <span className="text-sm text-muted-foreground line-through">
                              {formatCurrency(prices.regular)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="border-t border-border/60 bg-background/40 p-4">
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-10 whitespace-nowrap"
                          onClick={() => handleCartAction(product, false)}
                          disabled={
                            authLoading ||
                            cartAction?.productId === product._id ||
                            product.stock <= 0
                          }
                        >
                          {cartAction?.productId === product._id &&
                          cartAction.type === "add"
                            ? "Adding..."
                            : "Add to Cart"}
                        </Button>
                        <Button
                          size="sm"
                          className="h-10 whitespace-nowrap"
                          onClick={() => handleCartAction(product, true)}
                          disabled={
                            authLoading ||
                            cartAction?.productId === product._id ||
                            product.stock <= 0
                          }
                        >
                          {cartAction?.productId === product._id &&
                          cartAction.type === "buy"
                            ? "Adding..."
                            : "Buy Now"}
                        </Button>
                      </div>
                      <Link
                        href={`/product/${encodeURIComponent(product.slug)}`}
                        className="mt-2 inline-flex h-9 w-full items-center justify-center rounded-lg text-xs font-semibold text-primary transition-colors hover:bg-forest-50 hover:text-forest-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        View Details
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div ref={loadMoreRef} className="mt-8 text-center">
              {state.isWaitingForLoadMore ? (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest-200 border-t-primary" />
                  Loading next products...
                </div>
              ) : state.isLoadingMore ? (
                <p className="text-sm text-muted-foreground">Loading more products...</p>
              ) : state.page < state.totalPages ? (
                <p className="text-sm text-muted-foreground">Scroll to load more</p>
              ) : (
                state.total > 0 && (
                  <p className="text-sm text-muted-foreground">
                    All {state.total} products loaded
                  </p>
                )
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function ShopPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Skeleton className="h-64 w-full max-w-5xl rounded-xl" />
        </div>
      }
    >
      <ShopPageContent />
    </React.Suspense>
  );
}
