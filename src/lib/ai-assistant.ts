import { isHttpImageUrl, type ImageUrl } from "./image-url.ts";

export interface AssistantMessage {
  role: "user" | "assistant";
  text: string;
}

export interface AiCatalogProduct {
  _id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice?: number;
  unit: string;
  stock: number;
  images: ImageUrl[];
}

export interface GeminiTextResponse {
  text: string;
  model: string;
  source: "gemini" | "fallback";
  fallbackReason: AiFallbackReason | null;
}

export type AiFallbackReason =
  | "rate_limit"
  | "service_unavailable"
  | "timeout"
  | "no_information"
  | "incomplete_response"
  | "unknown_information";

const assistantFallbackMessages: Record<
  AiFallbackReason,
  { en: string; bn: string }
> = {
  rate_limit: {
    en: "I'm receiving too many requests right now. Please try again in a moment.",
    bn: "এই মুহূর্তে অনেক অনুরোধ আসছে। অনুগ্রহ করে একটু পরে আবার চেষ্টা করুন।",
  },
  service_unavailable: {
    en: "I'm having a little trouble processing your request right now. Please try again in a moment. I'm still here to help!",
    bn: "আপনার অনুরোধটি প্রক্রিয়া করতে আমার একটু সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পরে আবার চেষ্টা করুন—আমি সাহায্য করতে এখানেই আছি!",
  },
  timeout: {
    en: "I'm taking longer than expected to respond. Please try asking again in a moment.",
    bn: "উত্তর দিতে প্রত্যাশার চেয়ে বেশি সময় লাগছে। অনুগ্রহ করে একটু পরে আবার জিজ্ঞাসা করুন।",
  },
  no_information: {
    en: "I couldn't find enough reliable information to give you an accurate answer. Could you provide a little more context?",
    bn: "সঠিক উত্তর দেওয়ার মতো যথেষ্ট নির্ভরযোগ্য তথ্য খুঁজে পাইনি। অনুগ্রহ করে আরও কিছু প্রেক্ষাপট দেবেন?",
  },
  incomplete_response: {
    en: "I couldn't generate a complete answer for this question. Please try asking in a slightly different way.",
    bn: "এই প্রশ্নের জন্য সম্পূর্ণ উত্তর তৈরি করতে পারিনি। অনুগ্রহ করে একটু ভিন্নভাবে আবার জিজ্ঞাসা করুন।",
  },
  unknown_information: {
    en: "I'm not completely sure about this information, so I don't want to give you an incorrect answer.",
    bn: "এই তথ্য সম্পর্কে আমি পুরোপুরি নিশ্চিত নই, তাই ভুল তথ্য দিতে চাই না।",
  },
};

export function createAssistantFallback(
  languageContext: string,
  fallbackReason: AiFallbackReason,
): GeminiTextResponse {
  const isBengali = /[\u0980-\u09FF]/.test(languageContext);
  return {
    text: isBengali
      ? assistantFallbackMessages[fallbackReason].bn
      : assistantFallbackMessages[fallbackReason].en,
    model: "fallback",
    source: "fallback",
    fallbackReason,
  };
}

export function getAssistantFallbackReason(error: unknown): AiFallbackReason {
  if (!(error instanceof Error)) return "service_unavailable";
  if (/\[429\]|too many requests|rate limit/i.test(error.message)) {
    return "rate_limit";
  }
  if (/\[504\]|timed? ?out|timeout/i.test(error.message)) return "timeout";
  if (/\[404\]|no matching|not found/i.test(error.message)) {
    return "no_information";
  }
  if (/invalid response|incomplete/i.test(error.message)) {
    return "incomplete_response";
  }
  return "service_unavailable";
}

export interface ShoppingListItem {
  name: string;
  quantity?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function buildChatMessages(
  history: AssistantMessage[],
  latestMessage: string,
): AssistantMessage[] {
  const latestText = latestMessage.trim();
  if (!latestText || latestText.length > 4_000) {
    throw new Error("Enter a message between 1 and 4,000 characters.");
  }

  const messages = [
    ...history.slice(-19).map((message) => ({
      role: message.role,
      text: message.text.trim().slice(0, 4_000),
    })),
    { role: "user" as const, text: latestText },
  ].filter((message) => message.text.length > 0);

  while (
    messages.length > 20 ||
    messages.reduce((total, message) => total + message.text.length, 0) > 12_000
  ) {
    if (messages.length <= 1) {
      throw new Error("The message is too long to send.");
    }
    messages.shift();
  }
  return messages;
}

export function parseShoppingList(text: string): ShoppingListItem[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 1 || lines.length > 50) {
    throw new Error("Enter between 1 and 50 shopping-list items.");
  }

  return lines.map((line) => {
    const [rawName, ...quantityParts] = line.split("|");
    const name = rawName?.trim() ?? "";
    const quantity = quantityParts.join("|").trim();
    if (
      !name ||
      name.length > 120 ||
      quantityParts.length > 1 ||
      quantity.length > 60
    ) {
      throw new Error(
        "Each line must be a product name up to 120 characters, optionally followed by | and a quantity up to 60 characters.",
      );
    }
    return { name, ...(quantity ? { quantity } : {}) };
  });
}

export function parseDietaryRestrictions(text: string): string[] {
  const restrictions = text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (
    restrictions.length > 10 ||
    restrictions.some((item) => item.length > 100)
  ) {
    throw new Error(
      "Use at most 10 dietary restrictions, each up to 100 characters.",
    );
  }
  return restrictions;
}

export function parseBoundedInteger(
  value: string,
  label: string,
  minimum: number,
  maximum: number,
): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new Error(
      `${label} must be a whole number from ${minimum} to ${maximum}.`,
    );
  }
  return parsed;
}

export function parseGeminiTextResponse(value: unknown): GeminiTextResponse {
  const fallbackReasons: AiFallbackReason[] = [
    "rate_limit",
    "service_unavailable",
    "timeout",
    "no_information",
    "incomplete_response",
    "unknown_information",
  ];
  if (
    typeof value !== "object" ||
    value === null ||
    !("text" in value) ||
    !("model" in value) ||
    typeof value.text !== "string" ||
    typeof value.model !== "string" ||
    !value.text.trim() ||
    !value.model.trim() ||
    !("source" in value) ||
    (value.source !== "gemini" && value.source !== "fallback") ||
    !("fallbackReason" in value) ||
    (value.fallbackReason !== null &&
      (typeof value.fallbackReason !== "string" ||
        !fallbackReasons.includes(value.fallbackReason as AiFallbackReason))) ||
    (value.source === "gemini" && value.fallbackReason !== null) ||
    (value.source === "fallback" && value.fallbackReason === null)
  ) {
    throw new Error("The AI service returned an invalid response.");
  }
  return {
    text: value.text.trim(),
    model: value.model.trim(),
    source: value.source,
    fallbackReason: value.fallbackReason as AiFallbackReason | null,
  };
}

export function parseCatalogProducts(value: unknown): AiCatalogProduct[] {
  if (!isRecord(value) || !Array.isArray(value.products)) {
    throw new Error("The product catalog returned an invalid response.");
  }

  const products: AiCatalogProduct[] = [];
  const candidates: unknown[] = value.products;
  for (const candidate of candidates) {
    if (!isRecord(candidate)) continue;
    const product = candidate;
    if (
      typeof product !== "object" ||
      product === null ||
      !("_id" in product) ||
      !("name" in product) ||
      !("slug" in product) ||
      !("price" in product) ||
      !("unit" in product) ||
      !("stock" in product) ||
      !("isActive" in product) ||
      typeof product._id !== "string" ||
      typeof product.name !== "string" ||
      typeof product.slug !== "string" ||
      typeof product.price !== "number" ||
      !Number.isFinite(product.price) ||
      product.price < 0 ||
      typeof product.unit !== "string" ||
      typeof product.stock !== "number" ||
      !Number.isInteger(product.stock) ||
      product.stock < 1 ||
      product.isActive !== true
    ) {
      continue;
    }

    const discountPrice =
      "discountPrice" in product &&
      typeof product.discountPrice === "number" &&
      Number.isFinite(product.discountPrice) &&
      product.discountPrice >= 0 &&
      product.discountPrice < product.price
        ? product.discountPrice
        : undefined;
    const images =
      "images" in product && Array.isArray(product.images)
        ? product.images.filter(isHttpImageUrl)
        : [];
    products.push({
      _id: product._id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      ...(discountPrice !== undefined ? { discountPrice } : {}),
      unit: product.unit,
      stock: product.stock,
      images,
    });
  }
  return products.slice(0, 12);
}

export function buildCatalogSearchPath(query: string): string {
  const normalized = query.trim();
  if (!normalized || normalized.length > 200) {
    throw new Error("Search terms must be between 1 and 200 characters.");
  }
  const params = new URLSearchParams({
    search: normalized,
    limit: "50",
    page: "1",
  });
  return `/api/products?${params.toString()}`;
}

export function validateOptionalText(
  text: string,
  label: string,
  maximum: number,
): string | undefined {
  const normalized = text.trim();
  if (normalized.length > maximum) {
    throw new Error(`${label} must be no more than ${maximum} characters.`);
  }
  return normalized || undefined;
}

export function parsePositiveQuantity(value: string): number {
  const quantity = Number(value);
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 100_000) {
    throw new Error(
      "Quantity must be greater than 0 and no more than 100,000.",
    );
  }
  return quantity;
}
