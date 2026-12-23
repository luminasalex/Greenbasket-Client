async function getHttpError(response: Response, path: string): Promise<Error> {
  const fallback = `API request failed [${response.status}]: ${response.statusText}`;

  if (response.headers.get("content-type")?.includes("application/json")) {
    try {
      const payload: unknown = await response.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        (
          ("message" in payload && typeof payload.message === "string") ||
          ("error" in payload && typeof payload.error === "string")
        )
      ) {
        const serverMessage =
          "message" in payload && typeof payload.message === "string"
            ? payload.message
            : "error" in payload && typeof payload.error === "string"
              ? payload.error
              : "";
        if (response.status === 409 && /products/i.test(path)) {
          return new Error(
            serverMessage ||
              "This product could not be added because a matching value already exists. Please use a unique product name.",
          );
        }
        if (response.status === 409) {
          return new Error(
            serverMessage ||
              "This action conflicts with existing data. Please review and try again.",
          );
        }
        if (serverMessage.trim()) {
          return new Error(`API error [${response.status}]: ${serverMessage}`);
        }
      }
    } catch {
      return new Error(fallback);
    }
  }

  return new Error(fallback);
}

function notifyCartMutation(path: string, method: string): void {
  if (
    typeof window !== "undefined" &&
    method !== "GET" &&
    /^\/api\/carts(?:\/|$)/.test(path)
  ) {
    window.dispatchEvent(new Event("greenbasket:cart-updated"));
  }
}

/**
 * Typed API fetch wrapper for GreenBasket frontend.
 *
 * Provides consistent GET, POST, PUT, PATCH, and DELETE methods with:
 * - Base URL from NEXT_PUBLIC_API_URL env variable
 * - Cookie-based credentials included on every request
 * - Standardized JSON request/response handling
 * - Centralized error handling with useful messages
 * - Full TypeScript support with generics (no `any`)
 * - Support for the backend's success/error response structure
 *
 * Usage:
 *   import { api } from "@/lib/api"
 *
 *   // GET request
 *   const data = await api.get<Product>("/api/products")
 *
 *   // POST request with body
 *   const data = await api.post<{ quantity: number }>("/api/cart", { quantity: 1 })
 *
 *   // PUT request
 *   const data = await api.put("/api/profile", { name: "..." })
 *
 *   // PATCH request
 *   const data = await api.patch("/api/settings", { theme: "dark" })
 *
 *   // DELETE request
 *   const data = await api.del("/api/cart/123")
 *
 *   // Manual request with custom options
 *   const data = await api.raw("GET", "/api/products", { cache: "no-store" })
 */
function resolveApiUrl(baseURL: string, path: string): string {
  if (baseURL) {
    return new URL(`${baseURL}${path}`).toString()
  }
  if (typeof window !== "undefined") {
    return new URL(path, window.location.origin).toString()
  }
  return path
}

export const api = {
  /** Base URL for all API requests */
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "",

  /** GET request with JSON response */
  async get<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(resolveApiUrl(this.baseURL, path), {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      ...init,
    })

    if (!response.ok) {
      throw await getHttpError(response, path)
    }

    const json = await response.json()
    if (json.success === false || !json.success) {
      throw new Error(
        `API error [${response.status}]: ${json.error || "Unknown error"}`,
      )
    }
    return json.data as T
  },

  /** POST request with JSON body */
  async post<T, B>(path: string, body: B, init: RequestInit = {}): Promise<T> {
    const response = await fetch(resolveApiUrl(this.baseURL, path), {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      body: JSON.stringify(body),
      ...init,
    })

    if (!response.ok) {
      throw await getHttpError(response, path)
    }

    const json = await response.json()
    if (json.success === false || !json.success) {
      throw new Error(
        `API error [${response.status}]: ${json.error || "Unknown error"}`,
      )
    }
    notifyCartMutation(path, "POST")
    return json.data as T
  },

  /** PUT request with JSON body */
  async put<T, B>(path: string, body: B, init: RequestInit = {}): Promise<T> {
    const response = await fetch(resolveApiUrl(this.baseURL, path), {
      method: "PUT",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      body: JSON.stringify(body),
      ...init,
    })

    if (!response.ok) {
      throw await getHttpError(response, path)
    }

    const json = await response.json()
    if (json.success === false || !json.success) {
      throw new Error(
        `API error [${response.status}]: ${json.error || "Unknown error"}`,
      )
    }
    notifyCartMutation(path, "PUT")
    return json.data as T
  },

  /** PATCH request with JSON body */
  async patch<T, B>(path: string, body: B, init: RequestInit = {}): Promise<T> {
    const response = await fetch(resolveApiUrl(this.baseURL, path), {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      body: JSON.stringify(body),
      ...init,
    })

    if (!response.ok) {
      throw await getHttpError(response, path)
    }

    const json = await response.json()
    if (json.success === false || !json.success) {
      throw new Error(
        `API error [${response.status}]: ${json.error || "Unknown error"}`,
      )
    }
    notifyCartMutation(path, "PATCH")
    return json.data as T
  },

  /** DELETE request */
  async del<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(resolveApiUrl(this.baseURL, path), {
      method: "DELETE",
      credentials: "include",
      ...init,
    })

    if (!response.ok) {
      throw await getHttpError(response, path)
    }

    const json = await response.json()
    if (json.success === false || !json.success) {
      throw new Error(
        `API error [${response.status}]: ${json.error || "Unknown error"}`,
      )
    }
    notifyCartMutation(path, "DELETE")
    return json.data as T
  },

  /** Manual request - use when you need custom options (cache, etc.) */
  async raw(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, init: RequestInit = {}): Promise<any> {
    const options: RequestInit = {
      method,
      credentials: "include",
      ...init,
    }

    const response = await fetch(resolveApiUrl(this.baseURL, path), options)

    if (!response.ok) {
      throw await getHttpError(response, path)
    }

    return response.json()
  },
}