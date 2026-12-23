"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatCurrency, getApiErrorMessage } from "@/lib/cart-checkout";
import {
  isValidMoney,
  parseImageUrlsText,
  PRODUCT_UNITS,
  type ProductUnit,
} from "@/lib/product-management-schema";
import { isHttpImageUrl } from "@/lib/image-url";
import { z } from "zod";

interface AdminProduct {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  unit: ProductUnit;
  storeId: string;
  categoryId?: string;
  fixedCategorySlug?: string;
  fixedSubcategorySlug?: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
}

interface StoreOption {
  _id: string;
  name: string;
  isActive: boolean;
}

interface CategoryOption {
  _id: string;
  name: string;
  storeId: string;
  isActive: boolean;
}

interface FixedSubcategoryOption {
  id: string;
  slug: string;
  name: string;
}

interface FixedCategoryOption {
  id: string;
  slug: string;
  name: string;
  subcategories: FixedSubcategoryOption[];
}

interface ProductPage {
  products: AdminProduct[];
  total: number;
  page: number;
  totalPages: number;
}

interface ProductForm {
  name: string;
  slug: string;
  description: string;
  price: string;
  comparePrice: string;
  discountPrice: string;
  stock: string;
  unit: ProductUnit;
  storeId: string;
  categoryId: string;
  fixedCategorySlug: string;
  fixedSubcategorySlug: string;
  imagesText: string;
  isActive: boolean;
  isFeatured: boolean;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  comparePrice: "",
  discountPrice: "",
  stock: "0",
  unit: "piece",
  storeId: "",
  categoryId: "",
  fixedCategorySlug: "",
  fixedSubcategorySlug: "",
  imagesText: "",
  isActive: true,
  isFeatured: false,
};

const optionalMoney = z
  .string()
  .trim()
  .transform((value) => (value ? Number(value) : undefined))
  .refine((value) => value === undefined || isValidMoney(value), {
    message: "Enter a valid amount with at most two decimal places",
  });

const formSchema = z
  .object({
    name: z.string().trim().min(1, "Product name is required").max(160),
    slug: z.string().trim().min(1, "Product slug is required").max(180),
    description: z.string().trim().max(2000),
    price: z
      .string()
      .trim()
      .min(1, "Price is required")
      .transform(Number)
      .refine(isValidMoney, "Enter a valid price with at most two decimals"),
    comparePrice: optionalMoney,
    discountPrice: optionalMoney,
    stock: z
      .string()
      .trim()
      .min(1, "Stock is required")
      .transform(Number)
      .refine((value) => Number.isSafeInteger(value) && value >= 0, {
        message: "Stock must be a non-negative whole number",
      }),
    unit: z.enum(PRODUCT_UNITS),
    storeId: z.string().regex(/^[a-f\d]{24}$/i, "Choose a store"),
    categoryId: z.string(),
    fixedCategorySlug: z.string().trim().min(1, "Category is required"),
    fixedSubcategorySlug: z.string().trim().min(1, "Subcategory is required"),
    imagesText: z.string(),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
  })
  .superRefine((value, context) => {
    if (
      value.comparePrice !== undefined &&
      value.comparePrice < value.price
    ) {
      context.addIssue({
        code: "custom",
        path: ["comparePrice"],
        message: "Original price must be greater than or equal to price",
      });
    }
    if (
      value.discountPrice !== undefined &&
      value.discountPrice > value.price
    ) {
      context.addIssue({
        code: "custom",
        path: ["discountPrice"],
        message: "Discount price must not exceed price",
      });
    }
    const images = parseImageUrlsText(value.imagesText);
    if (images.length < 1 || images.length > 5) {
      context.addIssue({
        code: "custom",
        path: ["imagesText"],
        message: "Add between one and five image URLs",
      });
    } else if (images.some((image) => !isHttpImageUrl(image))) {
      context.addIssue({
        code: "custom",
        path: ["imagesText"],
        message: "Every image must use a valid HTTP or HTTPS URL",
      });
    }
  });

const PAGE_SIZE = 20;

function toForm(product: AdminProduct): ProductForm {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    price: String(product.price),
    comparePrice: product.comparePrice === undefined ? "" : String(product.comparePrice),
    discountPrice:
      product.discountPrice === undefined ? "" : String(product.discountPrice),
    stock: String(product.stock),
    unit: product.unit,
    storeId: product.storeId,
    categoryId: product.categoryId ?? "",
    fixedCategorySlug: product.fixedCategorySlug ?? "",
    fixedSubcategorySlug: product.fixedSubcategorySlug ?? "",
    imagesText: product.images.join("\n"),
    isActive: product.isActive,
    isFeatured: product.isFeatured,
  };
}

export function AdminProductManagement() {
  const [products, setProducts] = useState<ProductPage | null>(null);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [fixedCategories, setFixedCategories] = useState<FixedCategoryOption[]>([]);
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const productRequestId = useRef(0);

  const loadProducts = useCallback(async () => {
    const requestId = ++productRequestId.current;
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (query) params.set("search", query);
      const [productPage, storeOptions, categoryOptions, fixedCategoryOptions] =
        await Promise.all([
        api.get<ProductPage>(`/api/admin/products?${params.toString()}`, {
          cache: "no-store",
        }),
        api.get<StoreOption[]>("/api/stores", { cache: "no-store" }),
        api.get<CategoryOption[]>("/api/categories", { cache: "no-store" }),
        api.get<FixedCategoryOption[]>("/api/categories/fixed", { cache: "no-store" }),
      ]);
      if (requestId !== productRequestId.current) return;
      setProducts(productPage);
      setStores(storeOptions.filter((store) => store.isActive));
      setCategories(categoryOptions.filter((category) => category.isActive));
      setFixedCategories(fixedCategoryOptions);
    } catch (loadError) {
      if (requestId !== productRequestId.current) return;
      setError(getApiErrorMessage(loadError, "Unable to load admin products."));
    } finally {
      if (requestId === productRequestId.current) setIsLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) return loadProducts();
    });
    return () => {
      cancelled = true;
      productRequestId.current += 1;
    };
  }, [loadProducts]);

  const categoriesForStore = useMemo(
    () => categories.filter((category) => category.storeId === form.storeId),
    [categories, form.storeId],
  );

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFieldErrors({});
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        errors[key] ??= issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    const value = parsed.data;
    const payload = {
      name: value.name,
      slug: value.slug,
      description: value.description,
      price: value.price,
      ...(value.comparePrice !== undefined
        ? { comparePrice: value.comparePrice }
        : {}),
      ...(value.discountPrice !== undefined
        ? { discountPrice: value.discountPrice }
        : {}),
      stock: value.stock,
      unit: value.unit,
      storeId: value.storeId,
      ...(value.categoryId ? { categoryId: value.categoryId } : {}),
      fixedCategorySlug: value.fixedCategorySlug,
      fixedSubcategorySlug: value.fixedSubcategorySlug,
      images: parseImageUrlsText(value.imagesText),
      isActive: value.isActive,
      isFeatured: value.isFeatured,
    };

    setIsSaving(true);
    setError(null);
    try {
      if (editingId) {
        await api.put<AdminProduct, typeof payload>(
          `/api/admin/products/${encodeURIComponent(editingId)}`,
          payload,
        );
      } else {
        await api.post<AdminProduct, typeof payload>(
          "/api/admin/products",
          payload,
        );
      }
      resetForm();
      await loadProducts();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Unable to save this product."));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleProduct = async (product: AdminProduct) => {
    setBusyProductId(product._id);
    setError(null);
    try {
      if (product.isActive) {
        await api.del<AdminProduct>(
          `/api/admin/products/${encodeURIComponent(product._id)}`,
        );
      } else {
        await api.put<AdminProduct, { isActive: boolean }>(
          `/api/admin/products/${encodeURIComponent(product._id)}`,
          { isActive: true },
        );
      }
      await loadProducts();
    } catch (mutationError) {
      setError(
        getApiErrorMessage(mutationError, "Unable to update product status."),
      );
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-panel-fresh">
            Platform catalog
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Product management
          </h1>
          <p className="mt-1 text-sm text-panel-gray">
            Manage catalog products across active stores.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0 whitespace-nowrap"
          onClick={() => {
            setIsLoading(true);
            setError(null);
            void loadProducts();
          }}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </p>
      )}

      <form
        onSubmit={(event) => void submit(event)}
        className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {editingId ? "Edit product" : "Add a product"}
            </h2>
            <p className="mt-0.5 text-sm text-panel-gray">
              {editingId
                ? "Update catalog details and save your changes below."
                : "Create a new product listing assigned to an active store."}
            </p>
          </div>
          {editingId && (
            <Button type="button" variant="outline" size="sm" onClick={resetForm}>
              Cancel edit
            </Button>
          )}
        </div>
        {stores.length === 0 ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
            Create or activate a store before adding products.
          </p>
        ) : (
          <div className="space-y-5 rounded-xl border border-slate-100 bg-panel-canvas/60 p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Product name</span>
                <Input
                  required
                  className="gb-field"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
                {fieldErrors.name && <span className="block text-xs text-red-600">{fieldErrors.name}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Slug</span>
                <Input
                  required
                  className="gb-field"
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, slug: event.target.value }))
                  }
                />
                {fieldErrors.slug && <span className="block text-xs text-red-600">{fieldErrors.slug}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Store</span>
                <select
                  required
                  value={form.storeId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      storeId: event.target.value,
                      categoryId: "",
                    }))
                  }
                  className="gb-select min-h-10 w-full"
                >
                  <option value="">Select a store</option>
                  {stores.map((store) => (
                    <option key={store._id} value={store._id}>
                      {store.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.storeId && <span className="block text-xs text-red-600">{fieldErrors.storeId}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Category</span>
                <select
                  value={form.fixedCategorySlug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      fixedCategorySlug: event.target.value,
                      fixedSubcategorySlug: "",
                    }))
                  }
                  className="gb-select min-h-10 w-full"
                >
                  <option value="">Select fixed category</option>
                  {fixedCategories.map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.fixedCategorySlug && (
                  <span className="block text-xs text-red-600">
                    {fieldErrors.fixedCategorySlug}
                  </span>
                )}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Subcategory</span>
                <select
                  value={form.fixedSubcategorySlug}
                  disabled={!form.fixedCategorySlug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      fixedSubcategorySlug: event.target.value,
                    }))
                  }
                  className="gb-select min-h-10 w-full"
                >
                  <option value="">Select subcategory</option>
                  {fixedCategories
                    .find(
                      (category) => category.slug === form.fixedCategorySlug,
                    )
                    ?.subcategories.map((subcategory) => (
                      <option key={subcategory.id} value={subcategory.slug}>
                        {subcategory.name}
                      </option>
                    ))}
                </select>
                {fieldErrors.fixedSubcategorySlug && (
                  <span className="block text-xs text-red-600">
                    {fieldErrors.fixedSubcategorySlug}
                  </span>
                )}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Price</span>
                <Input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  className="gb-field tabular-nums"
                  value={form.price}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, price: event.target.value }))
                  }
                />
                {fieldErrors.price && <span className="block text-xs text-red-600">{fieldErrors.price}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Compare price</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  className="gb-field tabular-nums"
                  value={form.comparePrice}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, comparePrice: event.target.value }))
                  }
                />
                {fieldErrors.comparePrice && <span className="block text-xs text-red-600">{fieldErrors.comparePrice}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Discount price</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  className="gb-field tabular-nums"
                  value={form.discountPrice}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, discountPrice: event.target.value }))
                  }
                />
                {fieldErrors.discountPrice && <span className="block text-xs text-red-600">{fieldErrors.discountPrice}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Stock</span>
                <Input
                  required
                  type="number"
                  min="0"
                  step="1"
                  className="gb-field tabular-nums"
                  value={form.stock}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, stock: event.target.value }))
                  }
                />
                {fieldErrors.stock && <span className="block text-xs text-red-600">{fieldErrors.stock}</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                <span>Unit</span>
                <select
                  value={form.unit}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      unit: event.target.value as ProductUnit,
                    }))
                  }
                  className="gb-select min-h-10 w-full"
                >
                  {PRODUCT_UNITS.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1.5 text-sm font-medium text-slate-700">
              <span>Description</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                className="gb-field min-h-[5.5rem] w-full py-2.5"
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-slate-700">
              <span>Image URLs (one HTTP/HTTPS URL per line, 1-5)</span>
              <textarea
                required
                rows={3}
                value={form.imagesText}
                onChange={(event) =>
                  setForm((current) => ({ ...current, imagesText: event.target.value }))
                }
                className="gb-field min-h-[5.5rem] w-full py-2.5 font-mono text-xs"
              />
              {fieldErrors.imagesText && <span className="block text-xs text-red-600">{fieldErrors.imagesText}</span>}
            </label>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/70 pt-4">
              <div className="flex flex-wrap gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 accent-panel-forest"
                    checked={form.isActive}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, isActive: event.target.checked }))
                    }
                  />
                  Active
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 accent-panel-forest"
                    checked={form.isFeatured}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, isFeatured: event.target.checked }))
                    }
                  />
                  Featured
                </label>
              </div>
              <Button
                type="submit"
                className="bg-panel-forest text-white hover:bg-panel-deep"
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : editingId ? "Save changes" : "Add product"}
              </Button>
            </div>
            {fieldErrors.categoryId && <p className="text-xs text-red-600">{fieldErrors.categoryId}</p>}
          </div>
        )}
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setIsLoading(true);
            setError(null);
            setPage(1);
            setQuery(queryInput.trim());
          }}
          className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-panel-canvas/60 p-4 sm:px-5"
        >
          <Input
            type="search"
            value={queryInput}
            maxLength={200}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="Search products..."
            className="gb-field max-w-sm flex-1 bg-white"
          />
          <Button type="submit" variant="outline" className="shrink-0 whitespace-nowrap bg-white">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </Button>
        </form>
        {isLoading ? (
          <div className="space-y-3 p-5" role="status">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        ) : products?.products.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead className="border-b border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Store / Category</th>
                  <th className="px-5 py-3 text-right font-semibold">Price</th>
                  <th className="px-5 py-3 text-right font-semibold">Stock</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.products.map((product) => (
                  <tr
                    key={product._id}
                    className="bg-white transition-colors hover:bg-panel-canvas/55"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{product.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-panel-gray">{product.slug}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <p className="font-medium">
                        {stores.find((store) => store._id === product.storeId)?.name ?? "Unknown store"}
                      </p>
                      <p className="mt-0.5 text-xs text-panel-gray">
                        {categories.find((category) => category._id === product.categoryId)?.name ?? "No category"}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums">
                      <p className="font-semibold text-slate-950">{formatCurrency(product.discountPrice ?? product.price)}</p>
                      {product.comparePrice !== undefined && (
                        <p className="text-xs text-panel-gray line-through">{formatCurrency(product.comparePrice)}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right font-medium tabular-nums text-slate-700">
                      {product.stock} {product.unit}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant="outline"
                        className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${
                          product.isActive
                            ? "border-panel-fresh/30 bg-panel-fresh/10 text-panel-forest"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        {product.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="whitespace-nowrap"
                          onClick={() => {
                            setForm(toForm(product));
                            setEditingId(product._id);
                            setFieldErrors({});
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={product.isActive ? "destructive" : "outline"}
                          className="whitespace-nowrap"
                          disabled={busyProductId === product._id}
                          onClick={() => void toggleProduct(product)}
                        >
                          {product.isActive ? (
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {product.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {products.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-panel-canvas/60 px-5 py-3.5">
                <span className="text-xs font-medium tabular-nums text-panel-gray sm:text-sm">
                  Page {products.page} of {products.totalPages} · {products.total} products
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white"
                    disabled={page <= 1}
                    onClick={() => {
                      setIsLoading(true);
                      setPage((current) => current - 1);
                    }}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white"
                    disabled={page >= products.totalPages}
                    onClick={() => {
                      setIsLoading(true);
                      setPage((current) => current + 1);
                    }}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="px-6 py-12 text-center text-sm text-panel-gray">
            No products match this search.
          </p>
        )}
      </section>
    </section>
  );
}

export function ProductManagementPage() {
  const router = useRouter();
  const [isCheckingRole, setIsCheckingRole] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ role: string }>("/api/dashboard/me", { cache: "no-store" })
      .then((profile) => {
        if (cancelled) return;
        if (profile.role === "store_manager") {
          router.replace("/dashboard/store");
          return;
        }
        setIsAdmin(profile.role === "admin");
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error("Could not verify product-management role:", error);
          setIsAdmin(false);
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingRole(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (isCheckingRole) {
    return (
      <div
        role="status"
        className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
      >
        <span className="sr-only">Loading product management...</span>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-800"
      >
        Admin access is required to manage the platform product catalog.
      </p>
    );
  }
  return <AdminProductManagement />;
}
