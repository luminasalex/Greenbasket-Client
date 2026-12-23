"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";

export default function Error() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 text-center shadow-card">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-700 ring-1 ring-red-200/80">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold tabular-nums tracking-wider text-red-700">
          500
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          An unexpected error occurred. Our team has been notified and we&apos;re
          working on a fix.
        </p>
        <div className="mt-6">
          <a
            href="/"
            onClick={(e) => e.preventDefault()}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-forest-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Try again
          </a>
        </div>
      </div>
    </main>
  );
}
