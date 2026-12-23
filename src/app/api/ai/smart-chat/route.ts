import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url";
import { formatCurrency } from "@/lib/cart-checkout";

export const dynamic = "force-dynamic";

interface ChatMessageInput {
  role: "user" | "assistant";
  text: string;
}

interface RawProduct {
  _id?: unknown;
  name?: unknown;
  slug?: unknown;
  price?: unknown;
  comparePrice?: unknown;
  discountPrice?: unknown;
  stock?: unknown;
  unit?: unknown;
  images?: unknown;
  isActive?: unknown;
  isFeatured?: unknown;
  fixedCategorySlug?: unknown;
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
  image?: ImageUrl;
}

interface SmartChatActionLink {
  label: string;
  href: string;
}

function getBackendOrigin(requestOrigin: string): URL | null {
  const candidates = [
    process.env.BACKEND_API_URL?.trim(),
    process.env.NEXT_PUBLIC_API_URL?.trim(),
  ].filter((value): value is string => Boolean(value));

  for (const raw of candidates) {
    try {
      const parsed = new URL(raw);
      if (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        parsed.origin !== requestOrigin
      ) {
        return parsed;
      }
    } catch {
      continue;
    }
  }
  return null;
}

function normalizeProduct(raw: RawProduct): SmartChatProduct | null {
  if (
    typeof raw._id !== "string" ||
    typeof raw.name !== "string" ||
    typeof raw.slug !== "string" ||
    typeof raw.price !== "number" ||
    !Number.isFinite(raw.price) ||
    typeof raw.stock !== "number" ||
    !Number.isFinite(raw.stock) ||
    raw.isActive === false
  ) {
    return null;
  }

  const discountPrice =
    typeof raw.discountPrice === "number" &&
    Number.isFinite(raw.discountPrice) &&
    raw.discountPrice >= 0 &&
    raw.discountPrice < raw.price
      ? raw.discountPrice
      : undefined;

  const comparePrice =
    typeof raw.comparePrice === "number" &&
    Number.isFinite(raw.comparePrice) &&
    raw.comparePrice > (discountPrice ?? raw.price)
      ? raw.comparePrice
      : discountPrice !== undefined
        ? raw.price
        : undefined;

  const image = Array.isArray(raw.images)
    ? raw.images.find(isHttpImageUrl)
    : undefined;

  return {
    id: raw._id,
    name: raw.name,
    slug: raw.slug,
    price: raw.price,
    ...(comparePrice !== undefined ? { comparePrice } : {}),
    ...(discountPrice !== undefined ? { discountPrice } : {}),
    unit: typeof raw.unit === "string" ? raw.unit : "",
    stock: raw.stock,
    ...(image ? { image } : {}),
  };
}

function extractProductsList(payload: unknown): SmartChatProduct[] {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as Record<string, unknown>;
  const data =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;
  const list = Array.isArray(data.products) ? data.products : [];
  const normalized: SmartChatProduct[] = [];
  for (const item of list) {
    if (item && typeof item === "object") {
      const p = normalizeProduct(item as RawProduct);
      if (p) normalized.push(p);
    }
  }
  return normalized;
}

function extractSearchKeywords(text: string): string {
  const cleaned = text
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const stopWords = new Set([
    "i",
    "want",
    "need",
    "looking",
    "for",
    "find",
    "show",
    "me",
    "the",
    "a",
    "an",
    "some",
    "please",
    "what",
    "is",
    "are",
    "how",
    "much",
    "price",
    "buy",
    "get",
    "in",
    "on",
    "with",
    "and",
    "or",
    "do",
    "you",
    "have",
    "can",
    "order",
    "track",
    "my",
    "cart",
    "আমার",
    "আমি",
    "চাই",
    "কী",
    "কি",
    "কত",
    "দাম",
    "আছে",
    "দাও",
    "দেখাও",
    "অর্ডার",
    "করব",
    "কীভাবে",
    "পাবো",
    "হবে",
    "নিয়ে",
    "সব",
  ]);
  const tokens = cleaned
    .split(" ")
    .filter((word) => word.length >= 2 && !stopWords.has(word.toLowerCase()));
  return tokens.slice(0, 4).join(" ");
}

function isSafeInternalHref(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  return /^\/(shop|cart|checkout|sign-in|account\/orders|account\/addresses|account\/profile|product\/[a-zA-Z0-9._-]+)(\?.*)?$/.test(
    href,
  );
}

async function fetchJsonSafe<T>(
  url: string,
  cookieHeader: string | null,
  timeoutMs = 3500,
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: cookieHeader ? { cookie: cookieHeader } : undefined,
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildDefaultSuggestions(
  language: "bn" | "en",
  currentPath: string,
  hasCartItems: boolean,
): string[] {
  if (language === "bn") {
    if (currentPath.startsWith("/cart") && hasCartItems) {
      return [
        "আমার কার্টে কী কী আছে?",
        "৫০০ টাকার মধ্যে আর কী যোগ করতে পারি?",
        "চেকআউট কীভাবে করব?",
      ];
    }
    if (currentPath.startsWith("/account/orders")) {
      return [
        "আমার সর্বশেষ অর্ডারের অবস্থা কী?",
        "অর্ডার ক্যানসেল করার নিয়ম কী?",
        "পেমেন্ট পদ্ধতি কী কী?",
      ];
    }
    return [
      "আজকের সেরা ডিসকাউন্ট অফার দেখাও",
      "৫০০ টাকার মধ্যে বাজারের আইডিয়া দাও",
      "আমার অর্ডার ও কার্ট চেক করো",
    ];
  }

  if (currentPath.startsWith("/cart") && hasCartItems) {
    return [
      "Summarize my current cart",
      "Suggest snacks or essentials to add",
      "How does checkout & COD work?",
    ];
  }
  if (currentPath.startsWith("/account/orders")) {
    return [
      "What is my latest order status?",
      "Can I cancel an unpaid order?",
      "How does SSLCommerz payment work?",
    ];
  }
  return [
    "Show me today's best discount deals",
    "Plan fresh groceries under 500",
    "Check my cart & latest order",
  ];
}

function inferActionLink(
  query: string,
  language: "bn" | "en",
  hasCart: boolean,
  hasOrders: boolean,
): SmartChatActionLink | undefined {
  const lower = query.toLowerCase();
  if (/cart|কার্ট|bag/.test(lower) && hasCart) {
    return {
      label: language === "bn" ? "কার্ট দেখুন" : "Open Cart",
      href: "/cart",
    };
  }
  if (/checkout|চেকআউট|pay|পেমেন্ট/.test(lower) && hasCart) {
    return {
      label: language === "bn" ? "চেকআউটে যান" : "Go to Checkout",
      href: "/checkout",
    };
  }
  if (/order|অর্ডার|track|ট্র্যাক|cancel|ক্যানসেল/.test(lower) && hasOrders) {
    return {
      label: language === "bn" ? "আমার অর্ডার দেখুন" : "View My Orders",
      href: "/account/orders",
    };
  }
  if (/offer|deal|discount|অফার|ডিসকাউন্ট|shop|সবজি|ফল|পণ্য/.test(lower)) {
    return {
      label: language === "bn" ? "সব পণ্য দেখুন" : "Browse Shop",
      href: "/shop",
    };
  }
  return undefined;
}

export async function POST(request: NextRequest) {
  const backendUrl = getBackendOrigin(request.nextUrl.origin);
  if (!backendUrl) {
    return NextResponse.json(
      { success: false, error: "Backend API origin is not configured." },
      { status: 500 },
    );
  }

  let body: {
    messages?: ChatMessageInput[];
    language?: "bn" | "en";
    currentPath?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const messages = Array.isArray(body.messages)
    ? body.messages
        .filter(
          (m): m is ChatMessageInput =>
            (m?.role === "user" || m?.role === "assistant") &&
            typeof m?.text === "string" &&
            m.text.trim().length > 0,
        )
        .slice(-16)
    : [];

  if (messages.length === 0) {
    return NextResponse.json(
      { success: false, error: "At least one message is required." },
      { status: 400 },
    );
  }

  const language: "bn" | "en" = body.language === "bn" ? "bn" : "en";
  const currentPath =
    typeof body.currentPath === "string" ? body.currentPath.slice(0, 120) : "/";
  const latestUserText =
    [...messages].reverse().find((m) => m.role === "user")?.text ?? "";
  const cookieHeader = request.headers.get("cookie");
  const keywords = extractSearchKeywords(latestUserText);

  // Gather live store + user context in parallel
  const [catalogRaw, searchRaw, categoriesRaw, cartRaw, ordersRaw] =
    await Promise.all([
      fetchJsonSafe<unknown>(
        `${backendUrl.origin}/api/products?limit=24&sortBy=newest`,
        null,
      ),
      keywords
        ? fetchJsonSafe<unknown>(
            `${backendUrl.origin}/api/products?search=${encodeURIComponent(keywords)}&limit=10`,
            null,
          )
        : Promise.resolve(null),
      fetchJsonSafe<unknown>(
        `${backendUrl.origin}/api/categories/fixed`,
        null,
      ),
      cookieHeader
        ? fetchJsonSafe<unknown>(`${backendUrl.origin}/api/carts`, cookieHeader)
        : Promise.resolve(null),
      cookieHeader
        ? fetchJsonSafe<unknown>(
            `${backendUrl.origin}/api/orders`,
            cookieHeader,
          )
        : Promise.resolve(null),
    ]);

  const generalProducts = extractProductsList(catalogRaw);
  const searchProducts = extractProductsList(searchRaw);

  // Deduplicate live catalog map preferring search hits first
  const catalogMap = new Map<string, SmartChatProduct>();
  for (const p of [...searchProducts, ...generalProducts]) {
    if (!catalogMap.has(p.slug)) {
      catalogMap.set(p.slug, p);
    }
  }
  const allProducts = Array.from(catalogMap.values());
  const inStockProducts = allProducts.filter((p) => p.stock > 0);
  const discountedProducts = inStockProducts.filter(
    (p) => p.discountPrice !== undefined,
  );

  // Categories context
  const categoryNames: string[] = Array.isArray(categoriesRaw)
    ? categoriesRaw
        .map((c) =>
          c && typeof c === "object" && "name" in c && typeof c.name === "string"
            ? c.name
            : null,
        )
        .filter((name): name is string => Boolean(name))
    : Array.isArray((categoriesRaw as { data?: unknown[] } | null)?.data)
      ? ((categoriesRaw as { data: unknown[] }).data ?? [])
          .map((c) =>
            c &&
            typeof c === "object" &&
            "name" in c &&
            typeof c.name === "string"
              ? c.name
              : null,
          )
          .filter((name): name is string => Boolean(name))
      : [];

  // User cart summary (when authenticated)
  const cartItemsRaw =
    cartRaw &&
    typeof cartRaw === "object" &&
    "data" in cartRaw &&
    cartRaw.data &&
    typeof cartRaw.data === "object" &&
    "items" in cartRaw.data &&
    Array.isArray((cartRaw.data as { items: unknown[] }).items)
      ? (cartRaw.data as { items: Array<Record<string, unknown>> }).items
      : cartRaw &&
          typeof cartRaw === "object" &&
          "items" in cartRaw &&
          Array.isArray((cartRaw as { items: unknown[] }).items)
        ? (cartRaw as { items: Array<Record<string, unknown>> }).items
        : [];

  const hasCartItems = cartItemsRaw.length > 0;
  const cartByProductId = new Map(allProducts.map((p) => [p.id, p]));
  const cartSummaryLines = cartItemsRaw.slice(0, 12).map((item) => {
    const pid = typeof item.productId === "string" ? item.productId : "";
    const qty = typeof item.quantity === "number" ? item.quantity : 1;
    const matched = cartByProductId.get(pid);
    return matched
      ? `- ${matched.name} (${matched.unit}) × ${qty} @ ${formatCurrency(matched.discountPrice ?? matched.price)}`
      : `- Product ${pid} × ${qty}`;
  });

  // User orders summary (when authenticated)
  const ordersArray: Array<Record<string, unknown>> = Array.isArray(ordersRaw)
    ? (ordersRaw as Array<Record<string, unknown>>)
    : ordersRaw &&
        typeof ordersRaw === "object" &&
        "data" in ordersRaw &&
        Array.isArray((ordersRaw as { data: unknown[] }).data)
      ? ((ordersRaw as { data: unknown[] }).data as Array<
          Record<string, unknown>
        >)
      : [];
  const hasOrders = ordersArray.length > 0;
  const ordersSummaryLines = ordersArray.slice(0, 5).map((order) => {
    const id = typeof order._id === "string" ? order._id : "unknown";
    const status = typeof order.status === "string" ? order.status : "unknown";
    const paymentStatus =
      typeof order.paymentStatus === "string" ? order.paymentStatus : "unknown";
    const provider =
      typeof order.paymentProvider === "string"
        ? order.paymentProvider
        : "unknown";
    const total =
      typeof order.total === "number" ? formatCurrency(order.total) : "N/A";
    const items = Array.isArray(order.items)
      ? (order.items as Array<Record<string, unknown>>)
          .map((i) =>
            typeof i.name === "string"
              ? `${i.name} × ${typeof i.quantity === "number" ? i.quantity : 1}`
              : null,
          )
          .filter(Boolean)
          .join(", ")
      : "";
    return `- Order #${id}: status=${status}, payment=${paymentStatus} (${provider}), total=${total}${items ? `, items=[${items}]` : ""}`;
  });

  const isAuthenticated =
    Boolean(cookieHeader) && (cartRaw !== null || ordersRaw !== null);

  // Pick up to 4 most relevant in-stock products as fallback/default product cards
  const defaultMatchedProducts = (
    searchProducts.filter((p) => p.stock > 0).length > 0
      ? searchProducts.filter((p) => p.stock > 0)
      : /offer|deal|discount|অফার|ডিসকাউন্ট|কম|সস্তা|budget/.test(
            latestUserText.toLowerCase(),
          ) && discountedProducts.length > 0
        ? discountedProducts
        : []
  ).slice(0, 4);

  const catalogContextLines = inStockProducts.slice(0, 22).map((p) => {
    const activePrice = p.discountPrice ?? p.price;
    const discountPart =
      p.comparePrice !== undefined
        ? ` (was ${formatCurrency(p.comparePrice)})`
        : "";
    return `- slug="${p.slug}" | name="${p.name}" | unit="${p.unit}" | price=${formatCurrency(activePrice)}${discountPart} | stock=${p.stock}`;
  });

  const storeContextBlock = [
    `Current user page: ${currentPath}`,
    `User signed in: ${isAuthenticated ? "Yes" : "No"}`,
    `Available categories: ${categoryNames.join(", ") || "Fresh produce, pantry, essentials"}`,
    `Live in-stock catalog sample:\n${catalogContextLines.join("\n") || "No live catalog items loaded"}`,
    isAuthenticated
      ? `User cart (${cartItemsRaw.length} line items):\n${cartSummaryLines.join("\n") || "Cart is empty"}`
      : "User cart: Guest (not signed in)",
    isAuthenticated
      ? `User recent orders (${ordersArray.length} total):\n${ordersSummaryLines.join("\n") || "No orders placed yet"}`
      : "User recent orders: Guest (not signed in)",
    `Store policies:
- Checkout supports Cash on Delivery (COD) and Online Payment (SSLCommerz Sandbox / Test Mode).
- Online orders that remain unpaid for 1 hour are automatically cancelled; COD orders are never auto-cancelled by the payment timer.
- Pending or confirmed orders that are not paid yet can be cancelled from My Orders (/account/orders), which restores product stock automatically.
- Delivery addresses are managed at /account/addresses.
- Users can browse all groceries at /shop, view cart at /cart, and checkout at /checkout.`,
  ].join("\n\n");

  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });

      const systemInstruction = `You are GreenBasket AI — a super-smart, friendly, accurate grocery shopping concierge and customer support specialist.

Language requirement:
- Respond strictly in ${language === "bn" ? "natural, clear, polite Bengali (বাংলা)" : "clear, natural English"}.

Rules:
1. Ground EVERY product, price, stock count, cart detail, and order status strictly in the LIVE STORE CONTEXT below. Never invent products, prices, discounts, or order IDs.
2. When recommending groceries, recipes, meal ideas, or budget baskets, match them to actual slugs from the live in-stock catalog and list those exact slugs in "recommendedSlugs" (max 4).
3. Keep replies concise, scannable (short paragraphs or bullet points with **bold** highlights), and directly helpful.
4. If a guest asks about their personal orders or cart, politely let them know to sign in (/sign-in) and set actionLink to { "label": "${language === "bn" ? "সাইন ইন করুন" : "Sign In"}", "href": "/sign-in" }.
5. Provide 3 short, relevant follow-up prompts in "suggestedReplies" in the user's language.
6. Optionally provide one safe internal "actionLink" (href must be one of /shop, /cart, /checkout, /account/orders, /account/addresses, /account/profile, /sign-in).

LIVE STORE CONTEXT:
${storeContextBlock}`;

      const conversationPrompt = messages
        .map(
          (m) => `${m.role === "user" ? "Customer" : "Assistant"}: ${m.text}`,
        )
        .join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: conversationPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              reply: {
                type: "string",
                description: "Concise, helpful answer in the requested language.",
              },
              recommendedSlugs: {
                type: "array",
                items: { type: "string" },
                description:
                  "Up to 4 exact product slugs from the live catalog context relevant to the reply.",
              },
              suggestedReplies: {
                type: "array",
                items: { type: "string" },
                description: "3 short follow-up prompt suggestions.",
              },
              actionLink: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  href: { type: "string" },
                },
                required: ["label", "href"],
              },
            },
            required: ["reply", "recommendedSlugs", "suggestedReplies"],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (rawJson) {
        const parsed = JSON.parse(rawJson) as {
          reply?: string;
          recommendedSlugs?: string[];
          suggestedReplies?: string[];
          actionLink?: SmartChatActionLink;
        };

        if (typeof parsed.reply === "string" && parsed.reply.trim()) {
          const slugSet = new Set(
            Array.isArray(parsed.recommendedSlugs) ? parsed.recommendedSlugs : [],
          );
          const recommendedProducts = inStockProducts
            .filter((p) => slugSet.has(p.slug))
            .slice(0, 4);

          const finalProducts =
            recommendedProducts.length > 0
              ? recommendedProducts
              : defaultMatchedProducts;

          const suggestedReplies = Array.isArray(parsed.suggestedReplies)
            ? parsed.suggestedReplies
                .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
                .slice(0, 3)
            : buildDefaultSuggestions(language, currentPath, hasCartItems);

          const safeAction =
            parsed.actionLink &&
            typeof parsed.actionLink.label === "string" &&
            typeof parsed.actionLink.href === "string" &&
            isSafeInternalHref(parsed.actionLink.href)
              ? parsed.actionLink
              : inferActionLink(
                  latestUserText,
                  language,
                  hasCartItems,
                  hasOrders,
                );

          return NextResponse.json({
            text: parsed.reply.trim(),
            model: "gemini-4-hydrogen",
            source: "gemini",
            fallbackReason: null,
            recommendedProducts: finalProducts,
            suggestedReplies,
            ...(safeAction ? { actionLink: safeAction } : {}),
          });
        }
      }
    } catch (geminiError) {
      console.error("Smart chat Gemini error, falling back to backend AI:", geminiError);
    }
  }

  // Fallback path: forward context-enriched messages to authenticated backend /api/ai/chat
  if (!cookieHeader) {
    return NextResponse.json(
      {
        success: false,
        requiresAuth: true,
        error: "Sign in to chat with GreenBasket AI.",
        recommendedProducts: defaultMatchedProducts,
        suggestedReplies: buildDefaultSuggestions(
          language,
          currentPath,
          hasCartItems,
        ),
      },
      { status: 401 },
    );
  }

  try {
    const contextHint = [
      language === "bn"
        ? "Answer concisely in Bengali (বাংলা)."
        : "Answer concisely in English.",
      inStockProducts.length > 0
        ? `Live matching products: ${inStockProducts
            .slice(0, 8)
            .map(
              (p) =>
                `${p.name} (${p.unit}, ${formatCurrency(p.discountPrice ?? p.price)}, stock ${p.stock})`,
            )
            .join("; ")}.`
        : "",
      hasCartItems ? `Customer cart: ${cartSummaryLines.join(" | ")}.` : "",
      hasOrders
        ? `Customer recent orders: ${ordersSummaryLines.slice(0, 2).join(" | ")}.`
        : "",
    ]
      .filter(Boolean)
      .join(" ");

    const enrichedMessages = [
      ...messages.slice(0, -1),
      {
        role: "user" as const,
        text: `${contextHint}\n\nCustomer question: ${latestUserText}`.slice(
          0,
          4000,
        ),
      },
    ];

    const upstream = await fetch(`${backendUrl.origin}/api/ai/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: cookieHeader,
      },
      body: JSON.stringify({ messages: enrichedMessages }),
      cache: "no-store",
    });

    if (!upstream.ok) {
      const errorData = (await upstream.json().catch(() => null)) as {
        error?: string;
      } | null;
      return NextResponse.json(
        {
          success: false,
          requiresAuth: upstream.status === 401,
          error: errorData?.error || "AI chat request failed.",
          recommendedProducts: defaultMatchedProducts,
        },
        { status: upstream.status },
      );
    }

    const upstreamPayload = (await upstream.json()) as {
      data?: { text?: string; model?: string; source?: string; fallbackReason?: string | null };
      text?: string;
      model?: string;
      source?: string;
      fallbackReason?: string | null;
    };
    const core = upstreamPayload.data ?? upstreamPayload;
    const actionLink = inferActionLink(
      latestUserText,
      language,
      hasCartItems,
      hasOrders,
    );

    return NextResponse.json({
      text: typeof core.text === "string" ? core.text.trim() : "",
      model: typeof core.model === "string" ? core.model : "backend-ai",
      source: core.source === "fallback" ? "fallback" : "gemini",
      fallbackReason: core.fallbackReason ?? null,
      recommendedProducts: defaultMatchedProducts,
      suggestedReplies: buildDefaultSuggestions(
        language,
        currentPath,
        hasCartItems,
      ),
      ...(actionLink ? { actionLink } : {}),
    });
  } catch (error) {
    console.error("Smart chat proxy failure:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to reach the AI assistant right now.",
        recommendedProducts: defaultMatchedProducts,
      },
      { status: 502 },
    );
  }
}
