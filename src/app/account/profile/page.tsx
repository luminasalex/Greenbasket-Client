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
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-5 sm:px-6 sm:py-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-4xl">
              My Profile
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
              View and update your personal account information.
            </p>
          </div>
          {profile?.role === "customer" && (
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs sm:h-9 sm:px-3" asChild>
                <Link href="/account/addresses">Addresses</Link>
              </Button>
              <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs sm:h-9 sm:px-3" asChild>
                <Link href="/account/orders">My Orders</Link>
              </Button>
            </div>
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
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </CardContent>
          </Card>
        ) : !isAuthenticated ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-primary ring-1 ring-forest-200">
                <User className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                Sign in to view your profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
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
          <Card className="mx-auto max-w-lg border-red-200 text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl text-red-700">
                Could not load profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error}</p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={() => void loadProfile()}>Try Again</Button>
            </CardFooter>
          </Card>
        ) : profile ? (
          <Card className="overflow-hidden">
            <CardHeader className="bg-background/50 p-4 sm:p-6">
              <div className="flex flex-row items-center gap-3 sm:gap-4">
                <Avatar className="h-12 w-12 shrink-0 border border-forest-200 sm:h-16 sm:w-16">
                  {previewAvatarUrl && (
                    <AvatarImage
                      src={previewAvatarUrl}
                      alt={profile.name || "Profile avatar"}
                    />
                  )}
                  <AvatarFallback className="bg-forest-50 text-base font-semibold text-forest-800 sm:text-lg">
                    {getInitials(profile.name, profile.email)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <CardTitle className="truncate font-display text-lg sm:text-2xl">
                      {profile.name}
                    </CardTitle>
                    <Badge variant="secondary" className="text-[10px] capitalize sm:text-xs">
                      {profile.role.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <CardDescription className="mt-0.5 truncate text-xs sm:mt-1 sm:text-sm">
                    {profile.email}
                  </CardDescription>
                  {profile.phone && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums sm:mt-1 sm:text-xs">
                      Phone: {profile.phone}
                    </p>
                  )}
                </div>
              </div>
            </CardHeader>

            <Separator />

            <form onSubmit={(e) => void handleSubmit(e)}>
              <CardContent className="space-y-4 p-4 pt-4 sm:space-y-5 sm:p-6 sm:pt-6">
                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    Email Address
                  </label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={profile.email}
                    readOnly
                    disabled
                    className="bg-muted/70 text-muted-foreground"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Email is linked to your account sign-in and cannot be edited
                    here.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-1.5 block text-sm font-medium text-foreground"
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
                    className="mb-1.5 block text-sm font-medium text-foreground"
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
                    className="mb-1.5 block text-sm font-medium text-foreground"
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
                  <p className="mt-1.5 text-xs text-muted-foreground">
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

              <CardFooter className="flex flex-wrap justify-between gap-2 border-t border-border/60 bg-background/40 p-4 pt-3 sm:gap-3 sm:p-6 sm:pt-4">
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
