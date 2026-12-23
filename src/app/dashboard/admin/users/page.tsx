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
import type { AdminDashboardIdentity, UserCounts } from "@/lib/admin-dashboard";
import { AdminUsersPanel } from "../admin-management";
import {
  AdminPageHeader,
  UserSummaryTable,
  type ResourceState,
} from "../admin-shared";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<ResourceState<UserCounts>>({
    status: "loading",
  });
  const [profile, setProfile] = useState<ResourceState<AdminDashboardIdentity>>(
    { status: "loading" },
  );
  const [userPage, setUserPage] = useState(1);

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
        title="Users & managers"
        description="Filter and manage customer, store manager, and administrator accounts alongside role and status summaries."
      />

      <AdminUsersPanel
        adminProfileId={
          profile.status === "success" ? profile.data.id : undefined
        }
      />

      <section aria-labelledby="users-summary-heading">
        <Card className="overflow-hidden border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle
              id="users-summary-heading"
              className="font-display text-lg"
            >
              User role and status summary
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Aggregate role and account totals from the platform statistics
              API.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <UserSummaryTable
              state={users}
              page={userPage}
              onPageChange={setUserPage}
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
