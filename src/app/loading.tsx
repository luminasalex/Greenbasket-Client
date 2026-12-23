"use client"

import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { BrandLogo } from "@/components/ui/brand-logo"

export default function Loading() {
  return (
    <div className="min-h-screen bg-background p-8 flex flex-col items-center justify-center">
      <div className="flex gap-4">
        <Skeleton variant="3" />
        <Skeleton variant="2" />
        <Skeleton variant="1" />
      </div>
      <BrandLogo className="my-6" imageClassName="h-20 w-auto object-contain" />
      <h2 className="title mb-2">Loading GreenBasket</h2>
      <p className="desc">
        Please wait while we load the marketplace. This may take a moment.
      </p>
    </div>
  )
}