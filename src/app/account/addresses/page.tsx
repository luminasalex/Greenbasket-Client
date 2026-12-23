"use client";

import * as React from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Star,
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
  ADDRESS_LABELS,
  EMPTY_ADDRESS_FORM,
  addressFormSchema,
  type AddressFormInput,
} from "@/lib/address-schema";
import { getApiErrorMessage, type Address } from "@/lib/cart-checkout";

type FieldErrors = Partial<Record<keyof AddressFormInput, string>>;

export default function AddressesPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormInput>(EMPTY_ADDRESS_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [busyAddressId, setBusyAddressId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);

  const loadAddresses = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Address[]>("/api/addresses", {
        cache: "no-store",
      });
      setAddresses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to load your saved addresses."),
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let cancelled = false;
    api
      .get<Address[]>("/api/addresses", { cache: "no-store" })
      .then((data) => {
        if (cancelled) return;
        setAddresses(Array.isArray(data) ? data : []);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(err, "Unable to load your saved addresses."),
        );
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  const openAddDialog = () => {
    setEditingAddressId(null);
    setForm({
      ...EMPTY_ADDRESS_FORM,
      isDefault: addresses.length === 0,
    });
    setFieldErrors({});
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (address: Address) => {
    setEditingAddressId(address._id);
    setForm({
      label: address.label,
      firstName: address.firstName,
      lastName: address.lastName,
      street: address.street,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      country: address.country,
      phone: address.phone,
      isDefault: address.isDefault,
    });
    setFieldErrors({});
    setFormError(null);
    setDialogOpen(true);
  };

  const handleFieldChange = <K extends keyof AddressFormInput>(
    field: K,
    value: AddressFormInput[K],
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

    const parsed = addressFormSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof AddressFormInput | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);
    setFeedback(null);
    try {
      if (editingAddressId) {
        await api.put<Address, AddressFormInput>(
          `/api/addresses/${encodeURIComponent(editingAddressId)}`,
          parsed.data,
        );
        setFeedback({
          type: "success",
          message: "Address updated successfully.",
        });
      } else {
        await api.post<Address, AddressFormInput>(
          "/api/addresses",
          parsed.data,
        );
        setFeedback({
          type: "success",
          message: "Address added successfully.",
        });
      }
      setDialogOpen(false);
      await loadAddresses();
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, "Failed to save address. Please try again."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    setBusyAddressId(addressId);
    setFeedback(null);
    try {
      await api.post<Address, Record<string, never>>(
        `/api/addresses/${encodeURIComponent(addressId)}/default`,
        {},
      );
      setFeedback({
        type: "success",
        message: "Default delivery address updated.",
      });
      await loadAddresses();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to update default address.",
        ),
      });
    } finally {
      setBusyAddressId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const addressId = deleteTarget._id;
    setBusyAddressId(addressId);
    setFeedback(null);
    try {
      await api.del<{ success: true }>(
        `/api/addresses/${encodeURIComponent(addressId)}`,
      );
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: "Address deleted successfully.",
      });
      await loadAddresses();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to delete address."),
      });
    } finally {
      setBusyAddressId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-6 sm:py-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Saved Addresses
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
              Manage your delivery addresses for faster checkout.
            </p>
          </div>
          {isAuthenticated && (
            <Button size="sm" className="h-8 px-3 text-xs sm:h-10 sm:px-4 sm:text-sm" onClick={openAddDialog}>
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Add Address
            </Button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${
              feedback.type === "success"
                ? "border-forest-200 bg-forest-50 text-forest-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-52 w-full rounded-xl" />
            <Skeleton className="h-52 w-full rounded-xl" />
            <Skeleton className="h-52 w-full rounded-xl" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-primary ring-1 ring-forest-200">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                Sign in to manage addresses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Saved delivery addresses belong to your customer account.
              </p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button asChild>
                <Link href="/sign-in?callbackUrl=/account/addresses">
                  Sign In
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/shop">Browse Shop</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : error ? (
          <Card className="mx-auto max-w-lg border-red-200 text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl text-red-700">
                Could not load addresses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error}</p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={() => void loadAddresses()}>Try Again</Button>
            </CardFooter>
          </Card>
        ) : addresses.length === 0 ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-200">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                No saved addresses yet
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Add a delivery address so you can select it during checkout.
              </p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={openAddDialog}>
                <Plus />
                Add Your First Address
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {addresses.map((address) => {
              const isBusy = busyAddressId === address._id;
              return (
                <Card
                  key={address._id}
                  className={
                    address.isDefault
                      ? "border-primary bg-forest-50/30 ring-1 ring-primary/20"
                      : "transition-shadow hover:shadow-card-hover"
                  }
                >
                  <CardHeader className="p-3.5 pb-2 sm:p-6 sm:pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-forest-50 text-primary sm:h-8 sm:w-8">
                          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                        </span>
                        <CardTitle className="text-sm capitalize sm:text-base">
                          {address.label}
                        </CardTitle>
                      </div>
                      {address.isDefault && (
                        <Badge variant="secondary" className="text-[10px] sm:text-xs">Default</Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-0.5 p-3.5 pt-0 text-xs text-muted-foreground sm:space-y-1 sm:p-6 sm:pt-0 sm:text-sm">
                    <p className="font-semibold text-foreground">
                      {address.firstName} {address.lastName}
                    </p>
                    <p>{address.street}</p>
                    <p>
                      {address.city}, {address.state} {address.zipCode}
                    </p>
                    <p>{address.country}</p>
                    <p className="pt-1 text-[11px] tabular-nums sm:pt-1.5 sm:text-xs">
                      Phone: {address.phone}
                    </p>
                  </CardContent>

                  <CardFooter className="flex flex-wrap gap-1.5 border-t border-border/60 bg-background/40 p-3 pt-2.5 sm:gap-2 sm:p-6 sm:pt-3">
                    {!address.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs sm:h-9 sm:px-3"
                        disabled={isBusy}
                        onClick={() => void handleSetDefault(address._id)}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" />
                        ) : (
                          <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        )}
                        Set Default
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs sm:h-9 sm:px-3"
                      disabled={isBusy}
                      onClick={() => openEditDialog(address)}
                    >
                      <Pencil className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(address)}
                      className="h-8 px-2.5 text-xs text-red-700 hover:bg-red-50 hover:text-red-800 sm:h-9 sm:px-3"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Delete
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editingAddressId ? "Edit Address" : "Add New Address"}
            </DialogTitle>
            <DialogDescription>
              Enter your delivery details below. Required fields must not be
              empty.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="address-label"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Label
              </label>
              <select
                id="address-label"
                value={form.label}
                onChange={(e) =>
                  handleFieldChange(
                    "label",
                    e.target.value as AddressFormInput["label"],
                  )
                }
                className="gb-select"
              >
                {ADDRESS_LABELS.map((label) => (
                  <option key={label} value={label}>
                    {label.charAt(0).toUpperCase() + label.slice(1)}
                  </option>
                ))}
              </select>
              {fieldErrors.label && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.label}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="address-firstName"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  First Name
                </label>
                <Input
                  id="address-firstName"
                  value={form.firstName}
                  onChange={(e) =>
                    handleFieldChange("firstName", e.target.value)
                  }
                />
                {fieldErrors.firstName && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.firstName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="address-lastName"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Last Name
                </label>
                <Input
                  id="address-lastName"
                  value={form.lastName}
                  onChange={(e) =>
                    handleFieldChange("lastName", e.target.value)
                  }
                />
                {fieldErrors.lastName && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.lastName}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="address-street"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Street Address
              </label>
              <Input
                id="address-street"
                value={form.street}
                onChange={(e) => handleFieldChange("street", e.target.value)}
              />
              {fieldErrors.street && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.street}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="address-city"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  City
                </label>
                <Input
                  id="address-city"
                  value={form.city}
                  onChange={(e) => handleFieldChange("city", e.target.value)}
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.city}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="address-state"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  State
                </label>
                <Input
                  id="address-state"
                  value={form.state}
                  onChange={(e) => handleFieldChange("state", e.target.value)}
                />
                {fieldErrors.state && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.state}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="address-zipCode"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  ZIP Code
                </label>
                <Input
                  id="address-zipCode"
                  value={form.zipCode}
                  onChange={(e) => handleFieldChange("zipCode", e.target.value)}
                />
                {fieldErrors.zipCode && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.zipCode}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="address-country"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Country
                </label>
                <Input
                  id="address-country"
                  value={form.country}
                  onChange={(e) => handleFieldChange("country", e.target.value)}
                />
                {fieldErrors.country && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.country}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="address-phone"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Phone
                </label>
                <Input
                  id="address-phone"
                  value={form.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) =>
                  handleFieldChange("isDefault", e.target.checked)
                }
                className="h-4 w-4 rounded border-border accent-primary focus:ring-ring"
              />
              Set as default delivery address
            </label>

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
                {editingAddressId ? "Save Changes" : "Add Address"}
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
            <DialogTitle className="font-display text-xl">
              Delete Address
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this saved{" "}
              <span className="font-medium capitalize text-foreground">
                {deleteTarget?.label}
              </span>{" "}
              address?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={busyAddressId !== null}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={busyAddressId !== null}
            >
              {busyAddressId !== null && <Loader2 className="animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
