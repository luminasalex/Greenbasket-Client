import { z } from "zod";
import { isHttpImageUrl } from "@/lib/image-url";

export interface CustomerProfile {
  _id: string;
  betterAuthId: string;
  email: string;
  name: string;
  phone?: string;
  image?: string | null;
  role: "customer" | "store_manager" | "admin";
  isActive: boolean;
  isApproved: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const httpImageUrlSchema = z
  .string()
  .refine(
    (value) => value === value.trim(),
    "Avatar URL must not contain surrounding whitespace",
  )
  .url("Avatar URL must be a valid absolute URL")
  .refine(isHttpImageUrl, "Avatar URL must use http:// or https://");

export const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  phone: z
    .string()
    .trim()
    .max(40, "Phone number must be at most 40 characters"),
  image: z
    .string()
    .refine(
      (value) => value.length === 0 || isHttpImageUrl(value),
      "Avatar URL must be a valid http:// or https:// URL with no surrounding spaces",
    ),
});

export type ProfileFormInput = z.infer<typeof profileFormSchema>;

export const customerProfileUpdatePayloadSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(40).optional(),
    image: httpImageUrlSchema.optional(),
  })
  .strict()
  .refine((updates) => Object.keys(updates).length > 0, {
    message: "At least one profile field must be provided",
  });

export type CustomerProfileUpdatePayload = z.infer<
  typeof customerProfileUpdatePayloadSchema
>;
