import type { Metadata, Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";
import "./globals.css";
import "./css/shell.css";
import "./css/home.css";
import "./css/recipe.css";
import "./css/lists.css";
import "./css/extras.css";
import TelegramInit from "@/components/TelegramInit";
import AppProvider from "@/components/AppProvider";
import BottomNav from "@/components/BottomNav";

// Shriftlar next/font bilan build vaqtida yuklab olinib, o'zimizda (self-hosted) saqlanadi
const display = Unbounded({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-unbounded", display: "swap" });
const body = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-onest", display: "swap" });

export const metadata: Metadata = {
  title: "Ovqat tanla",
  description: "Oila bilan bugun nima pishirishni hal qiling",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5efe3" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1611" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className={`${display.variable} ${body.variable}`}>
      <body>
        <TelegramInit />
        <main className="app">
          <AppProvider>
            {children}
            <Suspense fallback={null}>
              <BottomNav />
            </Suspense>
          </AppProvider>
        </main>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}