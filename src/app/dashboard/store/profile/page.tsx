"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import { isHttpImageUrl } from "@/lib/image-url";

interface StaffProfile {
  name: string;
  email: string;
  phone?: string;
  image?: string | null;
  role: "store_manager" | "admin";
}

interface StaffProfilePayload {
  name: string;
  phone: string;
  image?: string;
}

export default function StoreManagerProfilePage() {
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<StaffProfile>("/api/profile", { cache: "no-store" })
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setName(data.name ?? "");
        setPhone(data.phone ?? "");
        setImage(isHttpImageUrl(data.image ?? "") ? (data.image ?? "") : "");
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(getApiErrorMessage(loadError, "Unable to load your profile."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    if (image && !isHttpImageUrl(image)) {
      setError("Profile image must be a valid HTTP(S) URL.");
      return;
    }

    setSaving(true);
    try {
      const updated = await api.put<StaffProfile, StaffProfilePayload>(
        "/api/profile",
        {
        name: name.trim(),
        phone: phone.trim(),
        ...(image ? { image } : {}),
        },
      );
      setProfile(updated);
      setSuccess("Profile updated successfully.");
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Unable to update your profile."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-72 w-full max-w-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">My Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          View and update your manager account profile.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </p>
      )}

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Email
              <Input value={profile?.email ?? ""} disabled className="mt-1" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Name
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Phone
              <Input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="mt-1"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Profile image URL
              <Input
                type="url"
                value={image}
                onChange={(event) => setImage(event.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="mt-1"
              />
            </label>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save profile"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
