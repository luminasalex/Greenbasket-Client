import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/use-toast";
import { StaffPublicRouteGuard } from "@/components/auth/staff-public-route-guard";
import { SupportAiChatbot } from "@/components/support-ai-chatbot";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GreenBasket",
  description: "Online Grocery Marketplace",
  icons: {
    icon: "/greenbasket-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${fraunces.variable}`}
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <StaffPublicRouteGuard>{children}</StaffPublicRouteGuard>
        <SupportAiChatbot />
        <Toaster />
      </body>
    </html>
  );
}
