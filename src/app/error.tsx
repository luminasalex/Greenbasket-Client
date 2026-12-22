"use client";

import * as React from "react";

export default function Error() {
  return (
    <div className="min-h-screen bg-background p-8 flex flex-col items-center justify-center">
      <div className="error-code">500</div>
      <h1 className="title">Something went wrong</h1>
      <p className="desc">
        An unexpected error occurred. Our team has been notified and we&apos;re
        working on a fix.
      </p>
      <p className="retry">
        <a
          href="/"
          onClick={(e) => e.preventDefault()}
          className="underline underline-offset-2 hover:text-primary"
        >
          Try again
        </a>
      </p>
    </div>
  );
}
