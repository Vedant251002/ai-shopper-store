import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-geist-sans", weight: "100 900" });

export const metadata: Metadata = {
  title: { default: "Fernway Market — AI Shopping Store", template: "%s · Fernway Market" },
  description: "Clothing, electronics, home and kitchen, beauty, sports and toys, with an AI shopper that recommends the right product in plain words.",
};

export const viewport: Viewport = { themeColor: "#060912" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}
