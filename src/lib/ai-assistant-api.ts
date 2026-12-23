import { api } from "@/lib/api";
import {
  buildCatalogSearchPath,
  parseCatalogProducts,
  parseGeminiTextResponse,
  type AssistantMessage,
  type GeminiTextResponse,
  type ShoppingListItem,
} from "./ai-assistant";

export interface MealPlanRequest {
  days: number;
  servings: number;
  preferences?: string;
  dietaryRestrictions?: string[];
}

export interface UnitGuidanceRequest {
  productName: string;
  quantity: number;
  unit: string;
  question?: string;
}

async function postGemini<T>(
  path: string,
  body: T,
): Promise<GeminiTextResponse> {
  const response = await api.post<unknown, T>(path, body);
  return parseGeminiTextResponse(response);
}

export interface SmartChatProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  unit: string;
  stock: number;
  image?: string;
}

export interface SmartChatActionLink {
  label: string;
  href: string;
}

export interface SmartChatResponse extends GeminiTextResponse {
  recommendedProducts: SmartChatProduct[];
  suggestedReplies: string[];
  actionLink?: SmartChatActionLink;
}

export async function requestSmartChat(input: {
  messages: AssistantMessage[];
  language: "bn" | "en";
  currentPath: string;
}): Promise<SmartChatResponse> {
  const response = await fetch("/api/ai/smart-chat", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { error?: string; requiresAuth?: boolean })
    | null;

  if (!response.ok || !payload) {
    const err = new Error(
      `API error [${response.status}]: ${payload?.error || response.statusText || "Request failed"}`,
    ) as Error & {
      requiresAuth?: boolean;
      recommendedProducts?: SmartChatProduct[];
    };
    err.requiresAuth = Boolean(payload?.requiresAuth) || response.status === 401;
    err.recommendedProducts = Array.isArray(payload?.recommendedProducts)
      ? (payload.recommendedProducts as SmartChatProduct[])
      : [];
    throw err;
  }

  const base = parseGeminiTextResponse(payload);
  return {
    ...base,
    recommendedProducts: Array.isArray(payload.recommendedProducts)
      ? (payload.recommendedProducts as SmartChatProduct[])
      : [],
    suggestedReplies: Array.isArray(payload.suggestedReplies)
      ? (payload.suggestedReplies as string[])
      : [],
    actionLink:
      payload.actionLink &&
      typeof payload.actionLink === "object" &&
      "label" in payload.actionLink &&
      "href" in payload.actionLink
        ? (payload.actionLink as SmartChatActionLink)
        : undefined,
  };
}

export function requestChat(messages: AssistantMessage[]) {
  return postGemini("/api/ai/chat", { messages });
}

export function requestRecommendations(query: string) {
  return postGemini("/api/ai/recommendations", { query });
}

export function requestShoppingList(
  items: ShoppingListItem[],
  preferences?: string,
) {
  return postGemini("/api/ai/shopping-list", {
    items,
    ...(preferences ? { preferences } : {}),
  });
}

export function requestMealPlan(input: MealPlanRequest) {
  return postGemini("/api/ai/meal-plan", input);
}

export function requestUnitGuidance(input: UnitGuidanceRequest) {
  return postGemini("/api/ai/unit-guidance", input);
}

export async function searchCatalogForRecommendations(query: string) {
  const response = await api.get<unknown>(buildCatalogSearchPath(query), {
    cache: "no-store",
  });
  const searchResults = parseCatalogProducts(response);
  const activeProducts = await Promise.all(
    searchResults.map(async (product) => {
      try {
        const detail = await api.get<unknown>(
          `/api/products/${encodeURIComponent(product.slug)}`,
          { cache: "no-store" },
        );
        return parseCatalogProducts({ products: [detail] })[0] ?? null;
      } catch (error) {
        if (error instanceof Error && /\[404\]/.test(error.message)) {
          return null;
        }
        throw error;
      }
    }),
  );
  return activeProducts.filter(
    (product): product is NonNullable<typeof product> => product !== null,
  );
}
