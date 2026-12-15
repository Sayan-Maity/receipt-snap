import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "ReceiptSnap — AI Receipt Scanner & Offline-First Expense Tracker",
  description:
    "Snap or pick any receipt to extract merchant, amount, category, date, and notes with Gemini AI while keeping offline-first speed and PostgreSQL cloud backup.",
  icons: {
    icon: "/images/icon.png",
  },
  openGraph: {
    title: "ReceiptSnap — AI Receipt Scanner & Expense Tracker",
    description:
      "Offline-first Android expense tracker with Gemini 3.5 Flash-Lite receipt OCR and scalable Fastify + Neon PostgreSQL backend.",
    images: [{ url: "/images/feature-graphic.png", width: 1024, height: 500 }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
