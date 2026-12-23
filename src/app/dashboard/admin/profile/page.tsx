"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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

  useEffect(() => {
    let cancelled = false;

    api
      .get<AdminDashboardIdentity>("/api/dashboard/me", { cache: "no-store" })
      .then((data) => {
        if (!cancelled) setProfile({ status: "success", data });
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
          <Button
            asChild
            variant="outline"
            size="sm"
            className="shrink-0 whitespace-nowrap"
          >
            <Link href="/account/profile">
              Edit personal profile
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <AdminProfileDetails state={profile} />
        </CardContent>
      </Card>
    </div>
  );
}
