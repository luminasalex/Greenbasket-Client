"use client";

import * as React from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Save, User } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import { isHttpImageUrl } from "@/lib/image-url";
import {
  customerProfileUpdatePayloadSchema,
  profileFormSchema,
  type CustomerProfile,
  type CustomerProfileUpdatePayload,
  type ProfileFormInput,
} from "@/lib/profile-schema";

type FieldErrors = Partial<Record<keyof ProfileFormInput, string>>;

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "GB";
  const parts = source.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts.length > 1 ? (parts[1]?.[0] ?? "") : "";
  return (first + second).toUpperCase() || "GB";
}

function toFormValues(profile: CustomerProfile): ProfileFormInput {
  return {
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    image: profile.image && isHttpImageUrl(profile.image) ? profile.image : "",
  };
}

export default function CustomerProfilePage() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [form, setForm] = useState<ProfileFormInput>({
    name: "",
    phone: "",
    image: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<CustomerProfile>("/api/profile", {
        cache: "no-store",
      });
      setProfile(data);
      setForm(toFormValues(data));
      setFieldErrors({});
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your profile."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let cancelled = false;
    api
      .get<CustomerProfile>("/api/profile", { cache: "no-store" })
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setForm(toFormValues(data));
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Unable to load your profile."));
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  const handleFieldChange = (field: keyof ProfileFormInput, value: string) => {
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
    setFeedback(null);

    const parsedForm = profileFormSchema.safeParse(form);
    if (!parsedForm.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsedForm.error.issues) {
        const key = issue.path[0] as keyof ProfileFormInput | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    const rawPayload: CustomerProfileUpdatePayload = {
      name: parsedForm.data.name,
      phone: parsedForm.data.phone,
      ...(parsedForm.data.image.length > 0
        ? { image: parsedForm.data.image }
        : {}),
    };

    const parsedPayload =
      customerProfileUpdatePayloadSchema.safeParse(rawPayload);
    if (!parsedPayload.success) {
      setFeedback({
        type: "error",
        message:
          parsedPayload.error.issues[0]?.message ??
          "Please provide valid profile details.",
      });
      return;
    }

    setFieldErrors({});
    setIsSaving(true);
    try {
      const updated = await api.put<
        CustomerProfile,
        CustomerProfileUpdatePayload
      >("/api/profile", parsedPayload.data);
      setProfile(updated);
      setForm(toFormValues(updated));
      setFeedback({
        type: "success",
        message: "Profile updated successfully.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to update your profile. Please try again.",
        ),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewAvatarUrl = isHttpImageUrl(form.image)
    ? form.image
    : profile?.image && isHttpImageUrl(profile.image)
      ? profile.image
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
            <p className="text-sm text-gray-500 mt-1">
              View and update your personal account information.
            </p>
          </div>
          {profile?.role === "customer" && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/account/addresses">Addresses</Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/account/orders">My Orders</Link>
              </Button>
            </div>
          )}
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
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        ) : !isAuthenticated ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
                <User className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">
                Sign in to view your profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Your profile details are tied to your GreenBasket account.
              </p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button asChild>
                <Link href="/sign-in?callbackUrl=/account/profile">Sign In</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/shop">Browse Shop</Link>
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
                Could not load profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{error}</p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={() => void loadProfile()}>Try Again</Button>
            </CardFooter>
          </Card>
        ) : profile ? (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <Avatar className="h-16 w-16 border border-gray-200">
                  {previewAvatarUrl && (
                    <AvatarImage
                      src={previewAvatarUrl}
                      alt={profile.name || "Profile avatar"}
                    />
                  )}
                  <AvatarFallback className="bg-green-100 text-green-800 text-lg font-semibold">
                    {getInitials(profile.name, profile.email)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-xl truncate">
                      {profile.name}
                    </CardTitle>
                    <Badge variant="secondary" className="capitalize">
                      {profile.role.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <CardDescription className="truncate mt-1">
                    {profile.email}
                  </CardDescription>
                  {profile.phone && (
                    <p className="text-xs text-gray-500 mt-1">
                      Phone: {profile.phone}
                    </p>
                  )}
                </div>
              </div>
            </CardHeader>

            <Separator />

            <form onSubmit={(e) => void handleSubmit(e)}>
              <CardContent className="space-y-5 pt-6">
                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Email Address
                  </label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={profile.email}
                    readOnly
                    disabled
                    className="bg-gray-100 text-gray-600"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Email is linked to your account sign-in and cannot be edited
                    here.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Full Name
                  </label>
                  <Input
                    id="profile-name"
                    value={form.name}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                    placeholder="Enter your full name"
                    maxLength={100}
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="profile-phone"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Phone Number
                  </label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value)}
                    placeholder="e.g. +880 1XXX-XXXXXX"
                    maxLength={40}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="profile-image"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Avatar URL (HTTP/HTTPS)
                  </label>
                  <Input
                    id="profile-image"
                    type="url"
                    value={form.image}
                    onChange={(e) => handleFieldChange("image", e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Enter a direct http:// or https:// image URL. File uploads
                    are not supported.
                  </p>
                  {fieldErrors.image && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.image}
                    </p>
                  )}
                </div>
              </CardContent>

              <CardFooter className="flex flex-wrap justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setForm(toFormValues(profile));
                    setFieldErrors({});
                    setFeedback(null);
                  }}
                  disabled={isSaving}
                >
                  Reset
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                  Save Changes
                </Button>
              </CardFooter>
            </form>
          </Card>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
