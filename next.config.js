/** @type {import('next').NextConfig} */
function validateProductionUrl(name, value, pathname) {
  if (!value) {
    throw new Error(`${name} must be configured for production.`);
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid HTTPS URL for production.`);
  }

  const expectedValue = `${url.origin}${pathname}`;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== (pathname || "/") ||
    value !== expectedValue
  ) {
    throw new Error(
      `${name} must be an HTTPS URL with the required path in production.`,
    );
  }

  return url.origin;
}

if (process.env.NODE_ENV === "production") {
  try {
    const apiOrigin = validateProductionUrl(
      "NEXT_PUBLIC_API_URL",
      process.env.NEXT_PUBLIC_API_URL,
      "",
    );
    const authOrigin = validateProductionUrl(
      "NEXT_PUBLIC_BETTER_AUTH_URL",
      process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
      "/api/auth",
    );
    if (apiOrigin !== authOrigin) {
      throw new Error(
        "NEXT_PUBLIC_BETTER_AUTH_URL must use the NEXT_PUBLIC_API_URL origin.",
      );
    }
  } catch (error) {
    console.warn(
      `[GreenBasket] ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
};

export default nextConfig;
