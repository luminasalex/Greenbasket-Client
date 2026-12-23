"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Languages,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  ShoppingBasket,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  requestSmartChat,
  type SmartChatActionLink,
  type SmartChatProduct,
} from "@/lib/ai-assistant-api";
import {
  buildChatMessages,
  createAssistantFallback,
  getAssistantFallbackReason,
  type AssistantMessage,
} from "@/lib/ai-assistant";
import {
  formatCurrency,
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout";
import { toast } from "@/components/ui/use-toast";
import { GreenBasketLogo } from "@/components/brand/greenbasket-logo";

type Language = "bn" | "en";

interface ChatBubble extends AssistantMessage {
  id: number;
  recommendedProducts?: SmartChatProduct[];
  suggestedReplies?: string[];
  actionLink?: SmartChatActionLink;
}

function getPageSuggestions(language: Language, pathname: string): string[] {
  if (language === "bn") {
    if (pathname.startsWith("/cart")) {
      return [
        "আমার কার্টে কী কী আছে?",
        "চেকআউট কীভাবে করব?",
        "আজকের ডিসকাউন্ট অফার দেখাও",
      ];
    }
    if (pathname.startsWith("/account/orders")) {
      return [
        "আমার সর্বশেষ অর্ডারের অবস্থা কী?",
        "অর্ডার ক্যানসেল করব কীভাবে?",
        "পেমেন্ট পদ্ধতি কী কী?",
      ];
    }
    return [
      "আজকের সেরা ডিসকাউন্ট অফার দেখাও",
      "৫০০ টাকার মধ্যে বাজারের আইডিয়া দাও",
      "আমার অর্ডার ও কার্ট চেক করো",
      "পেমেন্ট ও ডেলিভারি সম্পর্কে বলো",
    ];
  }

  if (pathname.startsWith("/cart")) {
    return [
      "Summarize my current cart",
      "Suggest essentials to add",
      "How do COD & online payments work?",
    ];
  }
  if (pathname.startsWith("/account/orders")) {
    return [
      "What is my latest order status?",
      "How can I cancel an order?",
      "Explain payment options",
    ];
  }
  return [
    "Show today's best discount deals",
    "Suggest groceries under 500",
    "Check my cart & latest order",
    "How does delivery & COD work?",
  ];
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessageText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-1" />;
        const isBullet = /^[-•*]\s+/.test(trimmed);
        if (isBullet) {
          return (
            <div key={index} className="flex items-start gap-1.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
              <span>{renderInlineBold(trimmed.replace(/^[-•*]\s+/, ""))}</span>
            </div>
          );
        }
        return <p key={index}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

const panelVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.94, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { type: "spring", stiffness: 380, damping: 30 },
  },
  exit: {
    opacity: 0,
    y: 24,
    scale: 0.94,
    filter: "blur(6px)",
    transition: { duration: 0.18 },
  },
};

const bubbleVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.22 } },
};

export function SupportAiChatbot() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [language, setLanguage] = React.useState<Language | null>(null);
  const [messages, setMessages] = React.useState<ChatBubble[]>([]);
  const [input, setInput] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const [addingProductId, setAddingProductId] = React.useState<string | null>(
    null,
  );
  const [addedProductIds, setAddedProductIds] = React.useState<Set<string>>(
    () => new Set(),
  );
  const sequence = React.useRef(0);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const nextId = () => {
    sequence.current += 1;
    return sequence.current;
  };

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isSending, open]);

  const buildWelcomeMessage = (selected: Language): ChatBubble => ({
    id: nextId(),
    role: "assistant",
    text:
      selected === "bn"
        ? "স্বাগতম! আমি **GreenBasket Smart AI**। প্রোডাক্ট খোঁজা, রেসিপি অনুযায়ী বাজার লিস্ট, সেরা ডিসকাউন্ট, কার্ট বা অর্ডার ট্র্যাকিং—সবকিছুতে সাহায্য করতে পারি!"
        : "Welcome! I'm **GreenBasket Smart AI**. Ask me to find fresh groceries, plan a budget basket, suggest recipe ingredients, or check your cart & orders!",
    suggestedReplies: getPageSuggestions(selected, pathname),
  });

  const chooseLanguage = (selected: Language) => {
    setLanguage(selected);
    setMessages([buildWelcomeMessage(selected)]);
  };

  const toggleLanguage = () => {
    const nextLang: Language = language === "bn" ? "en" : "bn";
    setLanguage(nextLang);
    if (messages.length <= 1) {
      setMessages([buildWelcomeMessage(nextLang)]);
    } else {
      setMessages((current) => [
        ...current,
        {
          id: nextId(),
          role: "assistant",
          text:
            nextLang === "bn"
              ? "ভাষা **বাংলা** করা হয়েছে। এখন কীভাবে সাহায্য করতে পারি?"
              : "Switched to **English**. How can I help you next?",
          suggestedReplies: getPageSuggestions(nextLang, pathname),
        },
      ]);
    }
  };

  const resetChat = () => {
    if (!language) return;
    setMessages([buildWelcomeMessage(language)]);
  };

  const handleQuickAddToCart = async (product: SmartChatProduct) => {
    if (!isAuthenticated) {
      setOpen(false);
      router.push(
        `/sign-in?callbackUrl=${encodeURIComponent(`/product/${product.slug}`)}`,
      );
      return;
    }

    setAddingProductId(product.id);
    try {
      await api.post<
        CartMutationResponse,
        { productId: string; quantity: number }
      >("/api/carts", { productId: product.id, quantity: 1 });
      setAddedProductIds((prev) => new Set(prev).add(product.id));
      window.dispatchEvent(new Event("greenbasket:cart-updated"));
      toast({
        title: "Added to cart",
        description: `${product.name} was added to your cart.`,
      });
    } catch (err) {
      toast({
        title: "Unable to add product",
        description: getApiErrorMessage(err, "Please try again."),
        variant: "destructive",
      });
    } finally {
      setAddingProductId(null);
    }
  };

  const sendMessage = async (text: string) => {
    const cleanText = text.trim();
    if (!cleanText || isSending) return;
    const activeLang: Language = language ?? "en";

    const userMessage: ChatBubble = {
      id: nextId(),
      role: "user",
      text: cleanText,
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsSending(true);

    try {
      const history = buildChatMessages(
        messages.map(({ role, text: msgText }) => ({ role, text: msgText })),
        cleanText,
      );
      const response = await requestSmartChat({
        messages: history,
        language: activeLang,
        currentPath: pathname,
      });

      setMessages((current) => [
        ...current,
        {
          id: nextId(),
          role: "assistant",
          text: response.text,
          recommendedProducts: response.recommendedProducts,
          suggestedReplies: response.suggestedReplies,
          actionLink: response.actionLink,
        },
      ]);
    } catch (error) {
      const errWithMeta = error as Error & {
        requiresAuth?: boolean;
        recommendedProducts?: SmartChatProduct[];
      };

      if (errWithMeta.requiresAuth) {
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: "assistant",
            text:
              activeLang === "bn"
                ? "ব্যক্তিগত AI চ্যাট, কার্ট ও অর্ডার দেখতে অনুগ্রহ করে **সাইন ইন** করুন। নিচে আপনার প্রশ্নের সাথে মিল থাকা পণ্যগুলো দেখতে পারেন:"
                : "Please **sign in** to chat with your personalized AI shopping assistant and view orders or cart. Meanwhile, here are matching products from our store:",
            recommendedProducts: errWithMeta.recommendedProducts ?? [],
            actionLink: {
              label: activeLang === "bn" ? "সাইন ইন করুন" : "Sign In",
              href: `/sign-in?callbackUrl=${encodeURIComponent(pathname || "/")}`,
            },
          },
        ]);
      } else {
        const languageContext = activeLang === "bn" ? "বাংলা" : "English";
        const fallback = createAssistantFallback(
          languageContext,
          getAssistantFallbackReason(error),
        );
        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: "assistant",
            text: fallback.text,
            recommendedProducts: errWithMeta.recommendedProducts ?? [],
            suggestedReplies: getPageSuggestions(activeLang, pathname),
          },
        ]);
      }
    } finally {
      setIsSending(false);
    }
  };

  const canSend = !loading && !isSending;
  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ transformOrigin: "bottom right" }}
            className="fixed bottom-[8.25rem] right-2.5 z-[70] flex h-[min(540px,calc(100vh-9.5rem))] w-[calc(100vw-1.25rem)] max-w-[420px] flex-col overflow-hidden rounded-2xl border border-white/60 bg-white/95 shadow-[0_30px_80px_-20px_rgba(15,50,30,0.45)] ring-1 ring-black/5 backdrop-blur-2xl md:bottom-24 md:right-5 md:h-[min(650px,calc(100vh-7rem))] md:w-[calc(100vw-1.5rem)] md:rounded-[26px] md:bg-white/95"
            aria-label="GreenBasket smart AI support chat"
          >
            {/* Header */}
            <header className="relative overflow-hidden bg-gradient-to-br from-forest-700 via-primary to-forest-950 px-4 pb-3.5 pt-3.5 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-emerald-300/20 blur-2xl" />

              <div className="relative flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="relative shrink-0">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                      <GreenBasketLogo className="h-6 w-6" />
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-forest-800 bg-emerald-400" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold tracking-tight">
                      GreenBasket Smart AI
                    </p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-white/80">
                      <Sparkles className="h-3 w-3 shrink-0 text-emerald-300" />
                      Live Catalog · Orders · Concierge
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {language && (
                    <>
                      <button
                        type="button"
                        onClick={toggleLanguage}
                        className="inline-flex h-7 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/25"
                        title={
                          language === "bn"
                            ? "Switch to English"
                            : "বাংলায় পরিবর্তন করুন"
                        }
                      >
                        <Languages className="h-3 w-3" />
                        <span>{language === "bn" ? "EN" : "বাংলা"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={resetChat}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white active:scale-95"
                        aria-label="Start new chat"
                        title="New chat"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white active:scale-95"
                    aria-label="Minimize support chat"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </header>

            {/* Body */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-forest-50/70 via-white to-white px-3.5 py-4 [scrollbar-width:thin]"
            >
              {!language ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-forest-100 bg-white p-4 shadow-sm"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-primary">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <p className="text-[15px] font-semibold text-foreground">
                    Meet GreenBasket Smart AI
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Find live products &amp; deals, plan recipes, add items to cart,
                    or track orders — choose your preferred language:
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => chooseLanguage("bn")}
                      className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-forest-600 to-primary px-3 py-3 text-left text-white shadow-md shadow-forest-900/20 transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                    >
                      <span className="block text-base font-semibold">বাংলা</span>
                      <span className="block text-[11px] text-white/75">
                        বাংলায় চ্যাট করুন
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => chooseLanguage("en")}
                      className="group rounded-xl border border-forest-200 bg-white px-3 py-3 text-left text-primary shadow-sm transition hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-md active:translate-y-0"
                    >
                      <span className="block text-base font-semibold">
                        English
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        Chat in English
                      </span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                <>
                  <AnimatePresence initial={false}>
                    {messages.map((message) => {
                      const isUser = message.role === "user";
                      const isLatestAssistant = message.id === lastAssistantId;
                      return (
                        <motion.div
                          key={message.id}
                          variants={bubbleVariants}
                          initial="hidden"
                          animate="visible"
                          className="space-y-2"
                        >
                          <div
                            className={`flex items-end gap-2 ${
                              isUser ? "justify-end" : "justify-start"
                            }`}
                          >
                            {!isUser && (
                              <span className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-forest-100">
                                <GreenBasketLogo className="h-4 w-4" />
                              </span>
                            )}
                            <div
                              className={`max-w-[84%] px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm ${
                                isUser
                                  ? "rounded-2xl rounded-br-md bg-gradient-to-br from-forest-600 to-primary text-primary-foreground shadow-forest-900/15"
                                  : "rounded-2xl rounded-bl-md border border-forest-100/80 bg-white text-foreground"
                              }`}
                            >
                              {isUser ? (
                                <span className="whitespace-pre-wrap">
                                  {message.text}
                                </span>
                              ) : (
                                <FormattedMessageText text={message.text} />
                              )}
                            </div>
                          </div>

                          {/* Interactive Product Recommendations */}
                          {!isUser &&
                            message.recommendedProducts &&
                            message.recommendedProducts.length > 0 && (
                              <div className="pl-9 space-y-1.5">
                                {message.recommendedProducts.map((product) => {
                                  const activePrice =
                                    product.discountPrice ?? product.price;
                                  const isAdding =
                                    addingProductId === product.id;
                                  const wasAdded =
                                    addedProductIds.has(product.id);

                                  return (
                                    <div
                                      key={product.id}
                                      className="flex items-center gap-2.5 rounded-xl border border-forest-100 bg-white p-2 shadow-sm transition hover:border-forest-300"
                                    >
                                      <Link
                                        href={`/product/${encodeURIComponent(product.slug)}`}
                                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-forest-50"
                                      >
                                        {product.image ? (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img
                                            src={product.image}
                                            alt={product.name}
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          <ShoppingBasket className="h-4 w-4 text-forest-700/60" />
                                        )}
                                      </Link>
                                      <div className="min-w-0 flex-1">
                                        <Link
                                          href={`/product/${encodeURIComponent(product.slug)}`}
                                          className="line-clamp-1 text-xs font-semibold text-foreground hover:text-primary"
                                        >
                                          {product.name}
                                        </Link>
                                        <div className="mt-0.5 flex items-baseline gap-1.5 text-[11px] tabular-nums">
                                          <span className="font-bold text-primary">
                                            {formatCurrency(activePrice)}
                                          </span>
                                          {product.comparePrice !== undefined && (
                                            <span className="text-[10px] text-muted-foreground line-through">
                                              {formatCurrency(
                                                product.comparePrice,
                                              )}
                                            </span>
                                          )}
                                          {product.unit && (
                                            <span className="text-[10px] text-muted-foreground">
                                              · {product.unit}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        disabled={isAdding || product.stock <= 0}
                                        onClick={() =>
                                          void handleQuickAddToCart(product)
                                        }
                                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-forest-50 px-2 text-[11px] font-semibold text-primary ring-1 ring-forest-200 transition hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
                                      >
                                        {isAdding ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : wasAdded ? (
                                          <Check className="h-3 w-3" />
                                        ) : (
                                          <Plus className="h-3 w-3" />
                                        )}
                                        <span>{wasAdded ? "Added" : "Add"}</span>
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          {/* Action link */}
                          {!isUser && message.actionLink && (
                            <div className="pl-9">
                              <Link
                                href={message.actionLink.href}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-forest-50 px-3 py-1.5 text-xs font-semibold text-primary ring-1 ring-forest-200/80 transition hover:bg-primary hover:text-primary-foreground"
                              >
                                <span>{message.actionLink.label}</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          )}

                          {/* Dynamic follow-up chips */}
                          {!isUser &&
                            isLatestAssistant &&
                            !isSending &&
                            message.suggestedReplies &&
                            message.suggestedReplies.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.1 }}
                                className="flex flex-wrap gap-1.5 pl-9 pt-0.5"
                              >
                                {message.suggestedReplies.map((suggestion) => (
                                  <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => void sendMessage(suggestion)}
                                    disabled={loading || isSending}
                                    className="rounded-full border border-forest-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-primary shadow-sm transition hover:-translate-y-0.5 hover:border-forest-300 hover:bg-forest-50 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {suggestion}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {isSending && (
                    <div className="flex items-end gap-2">
                      <span className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-forest-100">
                        <GreenBasketLogo className="h-4 w-4" />
                      </span>
                      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-forest-100/80 bg-white px-4 py-3 shadow-sm">
                        {[0, 1, 2].map((dot) => (
                          <motion.span
                            key={dot}
                            animate={{
                              y: [0, -4, 0],
                              opacity: [0.4, 1, 0.4],
                            }}
                            transition={{
                              duration: 0.9,
                              repeat: Infinity,
                              delay: dot * 0.15,
                              ease: "easeInOut",
                            }}
                            className="h-1.5 w-1.5 rounded-full bg-forest-500"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {loading && (
                    <p className="text-center text-xs text-muted-foreground">
                      Checking your session...
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            {language && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendMessage(input);
                }}
                className="border-t border-forest-100/80 bg-white/90 p-2.5 backdrop-blur"
              >
                <div
                  className={`flex items-center gap-2 rounded-full border bg-white py-1 pl-3.5 pr-1 shadow-sm transition ${
                    canSend
                      ? "border-forest-200 focus-within:border-forest-400 focus-within:ring-4 focus-within:ring-forest-100"
                      : "border-border opacity-80"
                  }`}
                >
                  <input
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    disabled={loading || isSending}
                    maxLength={4000}
                    placeholder={
                      language === "bn"
                        ? "পণ্য, রেসিপি বা অর্ডার নিয়ে প্রশ্ন করুন..."
                        : "Ask about products, recipes, deals or orders..."
                    }
                    className="h-9 min-w-0 flex-1 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground/70 outline-none disabled:cursor-not-allowed"
                  />
                  <button
                    type="submit"
                    disabled={!canSend || !input.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-forest-600 to-primary text-primary-foreground shadow-md shadow-forest-900/20 transition hover:scale-105 active:scale-95 disabled:opacity-40 disabled:shadow-none disabled:hover:scale-100"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Launcher */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((current) => !current)}
        className="fixed bottom-[4.5rem] right-3 z-[70] flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-forest-600 via-primary to-forest-900 text-primary-foreground shadow-[0_14px_32px_-8px_rgba(15,60,35,0.55)] ring-2 ring-white/80 md:bottom-5 md:right-5 md:h-14 md:w-14 md:shadow-[0_18px_40px_-10px_rgba(15,60,35,0.6)] md:ring-4"
        aria-label={open ? "Close support chat" : "Open support chat"}
      >
        {!open && (
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-forest-500/30" />
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? "close" : "open"}
            initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
            transition={{ duration: 0.2 }}
            className="flex"
          >
            {open ? (
              <ChevronDown className="h-5 w-5 md:h-6 md:w-6" />
            ) : (
              <GreenBasketLogo className="h-7 w-7 md:h-8 md:w-8" />
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </>
  );
}