"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { ChevronDown, Languages, Send, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { requestChat } from "@/lib/ai-assistant-api";
import {
  buildChatMessages,
  createAssistantFallback,
  getAssistantFallbackReason,
  type AssistantMessage,
} from "@/lib/ai-assistant";
import { GreenBasketLogo } from "@/components/brand/greenbasket-logo";

type Language = "bn" | "en";

interface ChatBubble extends AssistantMessage {
  id: number;
}

const SUGGESTIONS: Record<Language, string[]> = {
  bn: [
    "কীভাবে অর্ডার করব?",
    "অর্ডার ট্র্যাক করতে চাই",
    "কোন পেমেন্ট পদ্ধতি আছে?",
    "অর্ডার ক্যানসেল করবেন কীভাবে?",
    "সাপোর্টের সাথে কীভাবে যোগাযোগ করব?",
  ],
  en: [
    "How can I place an order?",
    "How can I track my order?",
    "What payment methods are available?",
    "How can I cancel an order?",
    "How can I contact support?",
  ],
};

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
  const { isAuthenticated, loading } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [language, setLanguage] = React.useState<Language | null>(null);
  const [messages, setMessages] = React.useState<ChatBubble[]>([]);
  const [input, setInput] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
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

  const chooseLanguage = (selected: Language) => {
    setLanguage(selected);
    setMessages([
      {
        id: nextId(),
        role: "assistant",
        text:
          selected === "bn"
            ? "স্বাগতম! আমি GreenBasket সাপোর্ট অ্যাসিস্ট্যান্ট। আমি কীভাবে সাহায্য করতে পারি?"
            : "Welcome! I'm the GreenBasket support assistant. How can I help you today?",
      },
    ]);
  };

  const sendMessage = async (text: string) => {
    const cleanText = text.trim();
    if (!cleanText || isSending) return;
    if (!isAuthenticated) return;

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
        messages.map(({ role, text }) => ({ role, text })),
        cleanText,
      );
      const languageInstruction =
        language === "bn"
          ? "Please answer in Bengali (বাংলা). "
          : "Please answer in English. ";
      const requestMessages: AssistantMessage[] = [
        ...history.slice(0, -1),
        {
          role: "user",
          text: `${languageInstruction}${history.at(-1)?.text ?? cleanText}`,
        },
      ];
      const response = await requestChat(requestMessages);
      setMessages((current) => [
        ...current,
        { id: nextId(), role: "assistant", text: response.text },
      ]);
    } catch (error) {
      const languageContext = language === "bn" ? "বাংলা" : "English";
      const fallback = createAssistantFallback(
        languageContext,
        getAssistantFallbackReason(error),
      );
      setMessages((current) => [
        ...current,
        { id: nextId(), role: "assistant", text: fallback.text },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const suggestions = language ? SUGGESTIONS[language] : [];
  const canSend = !loading && isAuthenticated && !isSending;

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
            className="fixed bottom-[8.25rem] right-2.5 z-[70] flex h-[min(520px,calc(100vh-9.5rem))] w-[calc(100vw-1.25rem)] max-w-[390px] flex-col overflow-hidden rounded-2xl border border-white/60 bg-white/95 shadow-[0_30px_80px_-20px_rgba(15,50,30,0.45)] ring-1 ring-black/5 backdrop-blur-2xl md:bottom-24 md:right-5 md:h-[min(640px,calc(100vh-7rem))] md:w-[calc(100vw-1.5rem)] md:rounded-[28px] md:bg-white/90"
            aria-label="GreenBasket support chat"
          >
            {/* Header */}
            <header className="relative overflow-hidden bg-gradient-to-br from-forest-600 via-primary to-forest-900 px-5 pb-4 pt-4 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-emerald-300/20 blur-2xl" />

              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                      <GreenBasketLogo className="h-7 w-7" />
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                      <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-forest-800 bg-emerald-400" />
                    </span>
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold tracking-tight">
                      GreenBasket Support
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-white/75">
                      <Sparkles className="h-3 w-3" />
                      AI assistant · Online
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white active:scale-95"
                  aria-label="Minimize support chat"
                >
                  <ChevronDown className="h-5 w-5" />
                </button>
              </div>
            </header>

            {/* Body */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-forest-50/70 via-white to-white px-4 py-5 [scrollbar-width:thin]"
            >
              {!language ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-forest-100 bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-primary">
                    <Languages className="h-5 w-5" />
                  </div>
                  <p className="text-[15px] font-semibold text-foreground">
                    Which language would you prefer?
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    কোন ভাষায় সাহায্য চান?
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => chooseLanguage("bn")}
                      className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-forest-600 to-primary px-3 py-3 text-left text-white shadow-md shadow-forest-900/20 transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                    >
                      <span className="block text-base font-semibold">বাংলা</span>
                      <span className="block text-[11px] text-white/70">
                        বাংলায় কথা বলুন
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => chooseLanguage("en")}
                      className="group rounded-xl border border-forest-200 bg-white px-3 py-3 text-left text-primary shadow-sm transition hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-md active:translate-y-0"
                    >
                      <span className="block text-base font-semibold">English</span>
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
                      return (
                        <motion.div
                          key={message.id}
                          variants={bubbleVariants}
                          initial="hidden"
                          animate="visible"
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
                            className={`max-w-[80%] whitespace-pre-wrap px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-sm ${
                              isUser
                                ? "rounded-2xl rounded-br-md bg-gradient-to-br from-forest-600 to-primary text-primary-foreground shadow-forest-900/15"
                                : "rounded-2xl rounded-bl-md border border-forest-100/80 bg-white text-foreground"
                            }`}
                          >
                            {message.text}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {messages.length === 1 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.15 }}
                      className="flex flex-wrap gap-2 pt-1"
                    >
                      {suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => void sendMessage(suggestion)}
                          disabled={loading || !isAuthenticated}
                          className="rounded-full border border-forest-200/80 bg-white px-3 py-1.5 text-xs font-medium text-primary shadow-sm transition hover:-translate-y-0.5 hover:border-forest-300 hover:bg-forest-50 hover:shadow disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </motion.div>
                  )}

                  {isSending && (
                    <div className="flex items-end gap-2">
                      <span className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-forest-100">
                        <GreenBasketLogo className="h-4 w-4" />
                      </span>
                      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-forest-100/80 bg-white px-4 py-3 shadow-sm">
                        {[0, 1, 2].map((dot) => (
                          <motion.span
                            key={dot}
                            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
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

                  {!loading && !isAuthenticated && (
                    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-900 shadow-sm">
                      Please{" "}
                      <Link
                        href="/sign-in?callbackUrl=/"
                        className="font-semibold underline underline-offset-2 hover:text-amber-700"
                      >
                        sign in
                      </Link>{" "}
                      to use GreenBasket support chat.
                    </div>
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
                className="border-t border-forest-100/80 bg-white/80 p-3 backdrop-blur"
              >
                <div
                  className={`flex items-center gap-2 rounded-full border bg-white py-1 pl-4 pr-1 shadow-sm transition ${
                    canSend
                      ? "border-forest-200 focus-within:border-forest-400 focus-within:ring-4 focus-within:ring-forest-100"
                      : "border-border opacity-80"
                  }`}
                >
                  <input
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    disabled={loading || !isAuthenticated || isSending}
                    maxLength={4000}
                    placeholder={
                      language === "bn"
                        ? "আপনার প্রশ্ন লিখুন..."
                        : "Type your question..."
                    }
                    className="h-9 min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 outline-none disabled:cursor-not-allowed"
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