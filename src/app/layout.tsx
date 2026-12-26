import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-geist-sans", weight: "100 900" });

export const metadata: Metadata = {
  title: { default: "Trailhead Bottles & Gear — AI Shopping Store", template: "%s · Trailhead" },
  description: "Insulated bottles, tumblers, kids bottles and gear, with an AI shopper that recommends the right product in plain words.",
};

export const viewport: Viewport = { themeColor: "#060912" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}
