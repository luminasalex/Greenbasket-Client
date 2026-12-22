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
