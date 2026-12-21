"use client"

import * as React from "react"

export function toast(params: {
  title: string
  description: string
  variant?: "default" | "destructive"
}) {
  alert(`${params.title}: ${params.description}`)
}