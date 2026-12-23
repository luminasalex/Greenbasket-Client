import type { Metadata } from "next";
import { Toaster } from "@/components/ui/use-toast";
import "./globals.css";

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
    <html lang="en">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
