"use client"

import * as React from "react"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background p-8 flex flex-col items-center justify-center">
      <div className="error-code">404</div>
      <h1 className="title">Page Not Found</h1>
      <p className="desc">
        The page you're looking for doesn't exist or has been removed.
      </p>
      <a
        href="/"
        className="btn"
      >
        Go to Homepage
      </a>
    </div>
  )
}