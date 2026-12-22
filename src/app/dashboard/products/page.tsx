"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  formatCurrency,
  getApiErrorMessage,
  getFirstValidImageUrl,
} from "@/lib/cart-checkout";
import {
  EMPTY_PRODUCT_FORM,
  PRODUCT_UNITS,
  parseImageUrlsText,
  productFormSchema,
  slugifyProductName,
  type CategoryOption,
  type ManagedProduct,
  type ManagedProductsResponse,
  type ProductFormValues,
  type ProductMutationPayload,
  type ProductUnit,
  type StoreOption,
} from "@/lib/product-management-schema";

type FieldErrors = Partial<Record<keyof ProductFormValues, string>>;

function toFormValues(product: ManagedProduct): ProductFormValues {
  return {
    name: product.name ?? "",
    description: product.description ?? "",
    categoryId: product.categoryId ?? "",
    price: String(product.price),
    discountPrice:
      product.discountPrice !== undefined ? String(product.discountPrice) : "",
    stock: String(product.stock),
    unit: product.unit,
    imageUrlsText: Array.isArray(product.images)
      ? product.images.join("\n")
      : "",
    isActive: product.isActive,
    isFeatured: product.isFeatured,
  };
}

export default function ProductManagementPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [products, setProducts] = useState<ManagedProduct[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ManagedProduct | null>(
    null,
  );
  const [form, setForm] = useState<ProductFormValues>(EMPTY_PRODUCT_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ManagedProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const categoriesById = useMemo(
    () => new Map(categories.map((cat) => [cat._id, cat.name])),
    [categories],
  );
  const storesById = useMemo(
    () => new Map(stores.map((store) => [store._id, store.name])),
    [stores],
  );

  const loadData = useCallback(async (targetPage: number, query: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "20",
      });
      if (query.trim().length > 0) {
        params.set("search", query.trim());
      }

      const [productsRes, categoryList, storeList] = await Promise.all([
        api.get<ManagedProductsResponse>(`/api/products?${params.toString()}`, {
          cache: "no-store",
        }),
        api.get<CategoryOption[]>("/api/categories", { cache: "no-store" }),
        api.get<StoreOption[]>("/api/stores", { cache: "no-store" }),
      ]);

      setProducts(
        Array.isArray(productsRes.products) ? productsRes.products : [],
      );
      setTotal(productsRes.total ?? 0);
      setTotalPages(Math.max(1, productsRes.totalPages ?? 1));
      setCategories(Array.isArray(categoryList) ? categoryList : []);
      setStores(Array.isArray(storeList) ? storeList : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load products right now."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (searchQuery.trim().length > 0) {
      params.set("search", searchQuery.trim());
    }

    Promise.all([
      api.get<ManagedProductsResponse>(`/api/products?${params.toString()}`, {
        cache: "no-store",
      }),
      api.get<CategoryOption[]>("/api/categories", { cache: "no-store" }),
      api.get<StoreOption[]>("/api/stores", { cache: "no-store" }),
    ])
      .then(([productsRes, categoryList, storeList]) => {
        if (cancelled) return;
        setProducts(
          Array.isArray(productsRes.products) ? productsRes.products : [],
        );
        setTotal(productsRes.total ?? 0);
        setTotalPages(Math.max(1, productsRes.totalPages ?? 1));
        setCategories(Array.isArray(categoryList) ? categoryList : []);
        setStores(Array.isArray(storeList) ? storeList : []);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Unable to load products right now."));
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, page, searchQuery]);

  const openCreateDialog = () => {
    setEditingProduct(null);
    setForm(EMPTY_PRODUCT_FORM);
    setFieldErrors({});
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (product: ManagedProduct) => {
    setEditingProduct(product);
    setForm(toFormValues(product));
    setFieldErrors({});
    setFormError(null);
    setDialogOpen(true);
  };

  const handleFieldChange = <K extends keyof ProductFormValues>(
    field: K,
    value: ProductFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = productFormSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ProductFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    const slug =
      editingProduct?.slug || slugifyProductName(parsed.data.name) || "";
    if (!slug) {
      setFieldErrors({ name: "Name must contain letters or numbers" });
      return;
    }

    // Never send client-trusted role or storeId ownership fields.
    // The backend derives and verifies ownership from the session.
    const payload: ProductMutationPayload = {
      name: parsed.data.name,
      slug,
      ...(parsed.data.description.length > 0
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.categoryId.length > 0
        ? { categoryId: parsed.data.categoryId }
        : {}),
      price: parsed.data.price,
      ...(parsed.data.discountPrice !== undefined
        ? { discountPrice: parsed.data.discountPrice }
        : {}),
      stock: parsed.data.stock,
      unit: parsed.data.unit,
      images: parseImageUrlsText(parsed.data.imageUrlsText),
      isActive: parsed.data.isActive,
      isFeatured: parsed.data.isFeatured,
    };

    setFieldErrors({});
    setIsSaving(true);
    setFeedback(null);
    try {
      if (editingProduct) {
        await api.put<ManagedProduct, ProductMutationPayload>(
          `/api/products/${encodeURIComponent(editingProduct._id)}`,
          payload,
        );
        setFeedback({
          type: "success",
          message: "Product updated successfully.",
        });
      } else {
        await api.post<ManagedProduct, ProductMutationPayload>(
          "/api/products",
          payload,
        );
        setFeedback({
          type: "success",
          message: "Product created successfully.",
        });
      }
      setDialogOpen(false);
      await loadData(page, searchQuery);
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          "Product could not be saved. Verify your role permissions and server product write endpoint.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setFeedback(null);
    try {
      await api.del<{ success: boolean }>(
        `/api/products/${encodeURIComponent(deleteTarget._id)}`,
      );
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: "Product deleted successfully.",
      });
      await loadData(page, searchQuery);
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Product could not be deleted. Verify your role permissions and server product delete endpoint.",
        ),
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Product Management
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage catalog products. Admins manage platform products; store
              managers are restricted to their own store server-side.
            </p>
          </div>
          {isAuthenticated && (
            <Button onClick={openCreateDialog}>
              <Plus />
              Add Product
            </Button>
          )}
        </div>

        <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-800">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Server-side authorization: this page never sends or trusts client
            roles or store ownership IDs. Product create, update, and delete
            requests are enforced by backend session ownership rules.
          </span>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mb-6 flex items-start gap-3 rounded-lg border p-4 text-sm ${
              feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
                <Package className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">
                Sign in to manage products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Product management requires an authorized Admin or Store Manager
                session verified by the server.
              </p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button asChild>
                <Link href="/sign-in?callbackUrl=/dashboard/products">
                  Sign In
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/shop">View Storefront</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : error ? (
          <Card className="max-w-lg mx-auto text-center border-red-200">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl text-red-700">
                Could not load products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{error}</p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={() => void loadData(page, searchQuery)}>
                Try Again
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <>
            {/* Search & Summary Bar */}
            <Card className="mb-6">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search products by name..."
                    className="pl-9"
                  />
                </div>
                <p className="text-sm text-gray-500">
                  {total} {total === 1 ? "product" : "products"} found
                </p>
              </CardContent>
            </Card>

            {products.length === 0 ? (
              <Card className="max-w-lg mx-auto text-center">
                <CardHeader>
                  <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                    <Package className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-xl">No products found</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">
                    {searchQuery.trim()
                      ? "Try a different search term or clear your filter."
                      : "Add your first product to get started."}
                  </p>
                </CardContent>
                <CardFooter className="justify-center">
                  <Button onClick={openCreateDialog}>
                    <Plus />
                    Add Product
                  </Button>
                </CardFooter>
              </Card>
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Store</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {products.map((product) => {
                        const imageUrl = getFirstValidImageUrl(product.images);
                        const categoryName = product.categoryId
                          ? (categoriesById.get(product.categoryId) ?? "—")
                          : "—";
                        const storeName =
                          storesById.get(product.storeId) ?? "Store";

                        return (
                          <tr key={product._id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <div className="h-11 w-11 shrink-0 rounded overflow-hidden bg-gray-100 flex items-center justify-center">
                                  {imageUrl ? (
                                    <Image
                                      src={imageUrl}
                                      alt={product.name}
                                      width={44}
                                      height={44}
                                      unoptimized
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-[10px] text-gray-400">
                                      N/A
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-gray-900 truncate">
                                    {product.name}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    Unit: {product.unit}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {categoryName}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {storeName}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900">
                                {formatCurrency(product.price)}
                              </div>
                              {product.discountPrice !== undefined && (
                                <div className="text-xs text-green-700">
                                  Sale: {formatCurrency(product.discountPrice)}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={
                                  product.stock === 0
                                    ? "destructive"
                                    : product.stock < 10
                                      ? "outline"
                                      : "secondary"
                                }
                              >
                                {product.stock} in stock
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                <Badge
                                  variant={
                                    product.isActive ? "default" : "outline"
                                  }
                                >
                                  {product.isActive ? "Active" : "Inactive"}
                                </Badge>
                                {product.isFeatured && (
                                  <Badge variant="secondary">Featured</Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Edit ${product.name}`}
                                  onClick={() => openEditDialog(product)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Delete ${product.name}`}
                                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                  onClick={() => setDeleteTarget(product)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() =>
                        setPage((prev) => Math.min(totalPages, prev + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? "Edit Product" : "Add New Product"}
            </DialogTitle>
            <DialogDescription>
              Use direct HTTP(S) URLs for product images. File uploads are not
              supported. Ownership is verified server-side.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="product-name"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Product Name
              </label>
              <Input
                id="product-name"
                value={form.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="e.g. Organic Hass Avocados"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="product-description"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Description
              </label>
              <textarea
                id="product-description"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  handleFieldChange("description", e.target.value)
                }
                placeholder="Short description of the product"
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="product-category"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Category
                </label>
                <select
                  id="product-category"
                  value={form.categoryId}
                  onChange={(e) =>
                    handleFieldChange("categoryId", e.target.value)
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">No category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.categoryId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.categoryId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="product-unit"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Unit
                </label>
                <select
                  id="product-unit"
                  value={form.unit}
                  onChange={(e) =>
                    handleFieldChange("unit", e.target.value as ProductUnit)
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {PRODUCT_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
                {fieldErrors.unit && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.unit}
                  </p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="product-price"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Price (USD)
                </label>
                <Input
                  id="product-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => handleFieldChange("price", e.target.value)}
                />
                {fieldErrors.price && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.price}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="product-discount"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Discount Price (optional)
                </label>
                <Input
                  id="product-discount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.discountPrice}
                  onChange={(e) =>
                    handleFieldChange("discountPrice", e.target.value)
                  }
                />
                {fieldErrors.discountPrice && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.discountPrice}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="product-stock"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Stock
                </label>
                <Input
                  id="product-stock"
                  type="number"
                  step="1"
                  min="0"
                  value={form.stock}
                  onChange={(e) => handleFieldChange("stock", e.target.value)}
                />
                {fieldErrors.stock && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.stock}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="product-images"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Image URLs (one HTTP/HTTPS URL per line)
              </label>
              <textarea
                id="product-images"
                rows={3}
                value={form.imageUrlsText}
                onChange={(e) =>
                  handleFieldChange("imageUrlsText", e.target.value)
                }
                placeholder="https://example.com/product-image.jpg"
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <p className="mt-1 text-xs text-gray-500">
                Only direct http:// or https:// image URLs are accepted. No
                uploads or base64 strings.
              </p>
              {fieldErrors.imageUrlsText && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.imageUrlsText}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    handleFieldChange("isActive", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                Active
              </label>

              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    handleFieldChange("isFeatured", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                Featured
              </label>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="animate-spin" />}
                {editingProduct ? "Save Changes" : "Create Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-gray-900">
                {deleteTarget?.name}
              </span>
              ? The server will verify ownership before removing it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="animate-spin" />}
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
