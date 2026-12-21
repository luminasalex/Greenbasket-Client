const HTTP_IMAGE_URL_PATTERN = /^https?:\/\//i;

export type ImageUrl = string;

export function isHttpImageUrl(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value !== value.trim() ||
    !HTTP_IMAGE_URL_PATTERN.test(value)
  ) {
    return false;
  }

  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.length > 0
    );
  } catch {
    return false;
  }
}
