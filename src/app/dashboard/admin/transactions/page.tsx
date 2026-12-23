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
import type { PaymentSummary } from "@/lib/admin-dashboard";
import { AdminPaymentsPanel } from "../admin-management";
import {
  AdminPageHeader,
  PaymentSummaryTable,
  type ResourceState,
} from "../admin-shared";

export default function AdminTransactionsPage() {
  const [payments, setPayments] = useState<ResourceState<PaymentSummary>>({
    status: "loading",
  });
  const [paymentPage, setPaymentPage] = useState(1);

  useEffect(() => {
    let cancelled = false;

    api
      .get<PaymentSummary>("/api/dashboard/admin/payments", {
        cache: "no-store",
      })
      .then((data) => {
        if (!cancelled) setPayments({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setPayments({
            status: "error",
            message: getApiErrorMessage(
              error,
              "Unable to load payment summary.",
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
        title="Transaction & payment"
        description="Browse individual payment transactions, inspect details, and review status and provider aggregates."
      />

      <AdminPaymentsPanel />

      <section aria-labelledby="payments-summary-heading">
        <Card className="overflow-hidden border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle
              id="payments-summary-heading"
              className="font-display text-lg"
            >
              Payment transaction summary
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Aggregate transaction counts and amounts grouped by status and
              provider.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <PaymentSummaryTable
              state={payments}
              page={paymentPage}
              onPageChange={setPaymentPage}
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
