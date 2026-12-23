import { z } from "zod";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !!url.hostname;
  } catch {
    return false;
  }
}

const httpUrlSchema = z.string().url().refine(isHttpUrl);

export const bannerInputSchema = z
  .object({
    imageUrl: httpUrlSchema,
    redirectUrl: httpUrlSchema,
    altText: z.string().trim().min(1).max(160),
    sortOrder: z.number().int().min(0).max(999),
    isActive: z.boolean(),
  })
  .strict();

export const bannerSchema = z
  .object({
    id: z.string().min(1),
    ...bannerInputSchema.shape,
  })
  .strict();

export type BannerInput = z.infer<typeof bannerInputSchema>;
export type Banner = z.infer<typeof bannerSchema>;

export function parseBanners(value: unknown): Banner[] {
  const result = z.array(bannerSchema).safeParse(value);
  if (!result.success) throw new Error("Banner data is invalid.");
  return result.data;
}
