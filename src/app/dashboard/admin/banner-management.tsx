"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import {
  bannerInputSchema,
  parseBanners,
  type Banner,
  type BannerInput,
} from "@/lib/banners";

interface BannerForm {
  imageUrl: string;
  redirectUrl: string;
  altText: string;
  sortOrder: string;
  isActive: boolean;
}

type Feedback = { kind: "success" | "error"; message: string } | null;

const initialForm: BannerForm = {
  imageUrl: "",
  redirectUrl: "",
  altText: "",
  sortOrder: "0",
  isActive: true,
};

const inputClassName = "gb-field py-2.5";

export function BannerManagement() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BannerForm>(initialForm);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const fetchBanners = useCallback(async () => {
    const response = await api.get<unknown>("/api/admin/banners", {
      cache: "no-store",
    });
    return parseBanners(response);
  }, []);

  const loadBanners = useCallback(async () => {
    try {
      setBanners(await fetchBanners());
    } catch (error) {
      setFeedback({
        kind: "error",
        message: getApiErrorMessage(error, "Unable to load banners."),
      });
    } finally {
      setLoading(false);
    }
  }, [fetchBanners]);

  useEffect(() => {
    let cancelled = false;
    fetchBanners()
      .then((items) => {
        if (!cancelled) setBanners(items);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setFeedback({
            kind: "error",
            message: getApiErrorMessage(error, "Unable to load banners."),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchBanners]);

  const resetForm = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  const saveBanner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = bannerInputSchema.safeParse({
      imageUrl: form.imageUrl,
      redirectUrl: form.redirectUrl,
      altText: form.altText,
      sortOrder: Number(form.sortOrder),
      isActive: form.isActive,
    });
    if (!result.success) {
      setFeedback({
        kind: "error",
        message: result.error.issues[0]?.message ?? "Enter valid banner details.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const response = editingId
        ? await api.patch<unknown, BannerInput>(
            `/api/admin/banners/${encodeURIComponent(editingId)}`,
            result.data,
          )
        : await api.post<unknown, BannerInput>("/api/admin/banners", result.data);
      parseBanners([response]);
      setFeedback({
        kind: "success",
        message: editingId ? "Banner updated." : "Banner added.",
      });
      resetForm();
      await loadBanners();
    } catch (error) {
      setFeedback({
        kind: "error",
        message: getApiErrorMessage(error, "Unable to save this banner."),
      });
    } finally {
      setSaving(false);
    }
  };

  const editBanner = (banner: Banner) => {
    setEditingId(banner.id);
    setForm({
      imageUrl: banner.imageUrl,
      redirectUrl: banner.redirectUrl,
      altText: banner.altText,
      sortOrder: String(banner.sortOrder),
      isActive: banner.isActive,
    });
    setFeedback(null);
  };

  const deleteBanner = async (banner: Banner) => {
    if (!window.confirm(`Delete "${banner.altText}" from the homepage slider?`)) {
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await api.del(`/api/admin/banners/${encodeURIComponent(banner.id)}`);
      if (editingId === banner.id) resetForm();
      setFeedback({ kind: "success", message: "Banner deleted." });
      await loadBanners();
    } catch (error) {
      setFeedback({
        kind: "error",
        message: getApiErrorMessage(error, "Unable to delete this banner."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="banners"
      aria-labelledby="admin-banners-heading"
      className="scroll-mt-24"
    >
      <Card className="border-slate-200/80 bg-white shadow-card">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle
            id="admin-banners-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Homepage slider banners
          </CardTitle>
          <CardDescription className="text-panel-gray">
            Add an image URL and the URL customers should open when they click
            the banner. Lower order numbers appear first.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <form
            onSubmit={(event) => void saveBanner(event)}
            className="grid gap-4 rounded-xl border border-slate-100 bg-panel-canvas/60 p-4 sm:p-5 md:grid-cols-2"
          >
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
              Image URL
              <input
                type="url"
                required
                maxLength={2_048}
                value={form.imageUrl}
                onChange={(event) =>
                  setForm((current) => ({ ...current, imageUrl: event.target.value }))
                }
                placeholder="https://example.com/banner.jpg"
                className={inputClassName}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
              Click-through URL
              <input
                type="url"
                required
                maxLength={2_048}
                value={form.redirectUrl}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    redirectUrl: event.target.value,
                  }))
                }
                placeholder="https://greenbasket.example.com/shop"
                className={inputClassName}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
              Image description (alt text)
              <input
                type="text"
                required
                maxLength={160}
                value={form.altText}
                onChange={(event) =>
                  setForm((current) => ({ ...current, altText: event.target.value }))
                }
                className={inputClassName}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-800">
              Display order
              <input
                type="number"
                min={0}
                max={999}
                step={1}
                required
                value={form.sortOrder}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    sortOrder: event.target.value,
                  }))
                }
                className={`${inputClassName} tabular-nums`}
              />
            </label>
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 md:col-span-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    isActive: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-panel-forest"
              />
              Show this banner on the homepage
            </label>
            <div className="flex flex-wrap gap-2.5 pt-1 md:col-span-2">
              <Button
                type="submit"
                disabled={saving}
                className="bg-panel-forest text-white hover:bg-panel-deep"
              >
                {editingId ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}
                {saving ? "Saving..." : editingId ? "Save changes" : "Add banner"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={resetForm}
                >
                  Cancel edit
                </Button>
              )}
            </div>
          </form>

          {feedback && (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                feedback.kind === "error"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-emerald-200 bg-emerald-50 text-panel-deep"
              }`}
            >
              {feedback.message}
            </p>
          )}

          {loading ? (
            <p
              role="status"
              className="rounded-xl border border-dashed border-slate-200 bg-panel-canvas/50 px-4 py-8 text-center text-sm text-panel-gray"
            >
              Loading banners...
            </p>
          ) : banners.length === 0 ? (
            <p
              role="status"
              className="rounded-xl border border-dashed border-slate-200 bg-panel-canvas/50 px-4 py-10 text-center text-sm text-panel-gray"
            >
              No homepage banners yet. Add one using an image URL above.
            </p>
          ) : (
            <ul className="space-y-3">
              {banners.map((banner) => (
                <li
                  key={banner.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-3.5 transition-colors hover:border-panel-fresh/35 sm:flex-row sm:items-center sm:p-4"
                >
                  <div className="overflow-hidden rounded-lg border border-slate-100 bg-panel-canvas sm:w-56 sm:shrink-0">
                    <Image
                      src={banner.imageUrl}
                      alt={banner.altText}
                      width={240}
                      height={105}
                      unoptimized
                      className="h-28 w-full object-cover sm:h-24"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-sm">
                    <p className="font-semibold text-slate-900">
                      {banner.altText}{" "}
                      <span className="font-normal text-panel-gray tabular-nums">
                        · Order {banner.sortOrder}
                      </span>
                    </p>
                    <p className="break-all text-xs text-panel-gray">
                      {banner.imageUrl}
                    </p>
                    <a
                      href={banner.redirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block break-all text-xs font-medium text-panel-forest underline-offset-2 hover:underline"
                    >
                      {banner.redirectUrl}
                    </a>
                    <p
                      className={`text-xs font-semibold ${
                        banner.isActive ? "text-panel-fresh" : "text-panel-gray"
                      }`}
                    >
                      {banner.isActive ? "Active on homepage" : "Hidden"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => editBanner(banner)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={saving}
                      onClick={() => void deleteBanner(banner)}
                    >
                      <Trash2 aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
