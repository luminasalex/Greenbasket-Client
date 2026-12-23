"use client"

import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BrandLogo } from "@/components/ui/brand-logo";

export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-border/80 bg-card p-8 text-center shadow-card">
        <BrandLogo className="mb-5" imageClassName="h-16 w-auto object-contain" priority />
        <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
          Loading GreenBasket
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Please wait while we load the marketplace. This may take a moment.
        </p>
        <div className="mt-6 flex w-full flex-col gap-2.5">
          <Skeleton variant="3" className="h-3.5 w-full" />
          <Skeleton variant="2" className="h-3.5 w-4/5 mx-auto" />
          <Skeleton variant="1" className="h-3.5 w-3/5 mx-auto" />
        </div>
      </div>
    </main>
  );
}