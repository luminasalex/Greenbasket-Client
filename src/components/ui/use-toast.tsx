"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { X } from "lucide-react";

interface ToastMessage {
  id: number;
  title: string;
  description: string;
  variant: "default" | "destructive";
}

type ToastListener = (message: ToastMessage) => void;

const listeners = new Set<ToastListener>();
let pendingMessages: ToastMessage[] = [];
let nextToastId = 0;

export function toast(params: {
  title: string;
  description: string;
  variant?: "default" | "destructive";
}) {
  const message: ToastMessage = {
    id: ++nextToastId,
    title: params.title,
    description: params.description,
    variant: params.variant ?? "default",
  };

  if (listeners.size === 0) {
    pendingMessages = [...pendingMessages.slice(-2), message];
    return;
  }

  listeners.forEach((listener) => listener(message));
}

export function Toaster() {
  const [messages, setMessages] = React.useState<ToastMessage[]>([]);

  React.useEffect(() => {
    const listener: ToastListener = (message) => {
      setMessages((current) => [...current.slice(-3), message]);
    };

    listeners.add(listener);
    pendingMessages.forEach(listener);
    pendingMessages = [];

    return () => {
      listeners.delete(listener);
    };
  }, []);

  const dismiss = (id: number) => {
    setMessages((current) => current.filter((message) => message.id !== id));
  };

  return (
    <ToastPrimitive.Provider duration={5000} swipeDirection="right">
      {messages.map((message) => {
        const isDestructive = message.variant === "destructive";

        return (
          <ToastPrimitive.Root
            key={message.id}
            open
            onOpenChange={(open) => {
              if (!open) dismiss(message.id);
            }}
            className={`grid grid-cols-[1fr_auto] items-start gap-4 rounded-lg border p-4 shadow-lg outline-none ${
              isDestructive
                ? "border-red-300 bg-red-50 text-red-950"
                : "border-slate-200 bg-white text-slate-950"
            }`}
          >
            <div className="space-y-1">
              <ToastPrimitive.Title className="text-sm font-semibold">
                {message.title}
              </ToastPrimitive.Title>
              <ToastPrimitive.Description className="text-sm opacity-90">
                {message.description}
              </ToastPrimitive.Description>
            </div>
            <ToastPrimitive.Close
              aria-label="Dismiss notification"
              className="rounded p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport
        aria-label="Notifications"
        className="fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col-reverse gap-2 p-4 sm:max-w-sm"
      />
    </ToastPrimitive.Provider>
  );
}
