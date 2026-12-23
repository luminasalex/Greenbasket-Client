"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import type {
  AdminDashboardIdentity,
  AdminUserFilters,
  UserCounts,
} from "@/lib/admin-dashboard";
import { AdminUsersPanel } from "../admin-management";
import {
  AdminPageHeader,
  ApprovalAvailability,
  type ResourceState,
} from "../admin-shared";

const PENDING_MANAGER_FILTERS: AdminUserFilters = {
  role: "store_manager",
  isActive: "",
  isApproved: "false",
};

export default function AdminApprovalsPage() {
  const [users, setUsers] = useState<ResourceState<UserCounts>>({
    status: "loading",
  });
  const [profile, setProfile] = useState<ResourceState<AdminDashboardIdentity>>(
    { status: "loading" },
  );

  useEffect(() => {
    let cancelled = false;

    api
      .get<UserCounts>("/api/dashboard/admin/users", { cache: "no-store" })
      .then((data) => {
        if (!cancelled) setUsers({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setUsers({
            status: "error",
            message: getApiErrorMessage(error, "Unable to load user summary."),
          });
        }
      });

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
        eyebrow="Platform administration"
        title="Manager approvals"
        description="Review store managers awaiting approval and activate or reject their store dashboard access."
      />

      <section aria-labelledby="approvals-queue-heading">
        <Card className="border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle
              id="approvals-queue-heading"
              className="font-display text-lg"
            >
              Approval queue summary
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Pending approval count reported by the admin user summary API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ApprovalAvailability state={users} />
          </CardContent>
        </Card>
      </section>

      <AdminUsersPanel
        adminProfileId={
          profile.status === "success" ? profile.data.id : undefined
        }
        initialFilters={PENDING_MANAGER_FILTERS}
      />
    </div>
  );
}
