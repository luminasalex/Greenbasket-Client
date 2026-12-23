"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import { isHttpImageUrl } from "@/lib/image-url";
import { Input } from "@/components/ui/input";
import type { AdminDashboardIdentity } from "@/lib/admin-dashboard";
import {
  AdminPageHeader,
  AdminProfileDetails,
  type ResourceState,
} from "../admin-shared";

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<ResourceState<AdminDashboardIdentity>>(
    { status: "loading" },
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.get<AdminDashboardIdentity>("/api/dashboard/me", { cache: "no-store" }),
      api.get<{ name: string; phone?: string; image?: string | null }>("/api/profile", { cache: "no-store" }),
    ])
      .then(([identity, editable]) => {
        if (cancelled) return;
        setProfile({ status: "success", data: identity });
        setName(editable.name ?? "");
        setPhone(editable.phone ?? "");
        setImage(isHttpImageUrl(editable.image ?? "") ? (editable.image ?? "") : "");
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProfile({
            status: "error",
            message: getApiErrorMessage(
              error,
              "Unable to load your admin profile.",
            ),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setEditError(null);
    if (!name.trim()) {
      setEditError("Name is required.");
      return;
    }
    if (image && !isHttpImageUrl(image)) {
      setEditError("Profile image must be a valid HTTP(S) URL.");
      return;
    }
    setSaving(true);
    try {
      await api.put<unknown, {
        name: string;
        phone: string;
        image?: string;
      }>("/api/profile", {
        name: name.trim(),
        phone: phone.trim(),
        ...(image ? { image } : {}),
      });
      setMessage("Profile updated successfully.");
    } catch (error) {
      setEditError(getApiErrorMessage(error, "Unable to update your profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Account"
        title="Admin profile"
        description="Verified administrator identity details returned by the dashboard authorization API."
      />

      <Card className="max-w-2xl border-slate-200/80 shadow-sm">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="font-display text-lg">
              Administrator identity
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Verified profile details returned for the signed-in admin.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <AdminProfileDetails state={profile} />
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Edit personal profile</CardTitle>
          <CardDescription>
            Update the editable fields for your own account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {editError && (
            <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {editError}
            </p>
          )}
          {message && (
            <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {message}
            </p>
          )}
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Name
              <Input value={name} onChange={(event) => setName(event.target.value)} className="mt-1" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Phone
              <Input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Profile image URL
              <Input type="url" value={image} onChange={(event) => setImage(event.target.value)} className="mt-1" />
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
