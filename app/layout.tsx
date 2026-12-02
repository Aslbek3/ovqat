import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import "./globals.css";
import "./css/extras.css";
import "./css/extras-lists.css";
import "./css/fix-home.css";
import "./css/fix-recipe.css";
import "./css/fix-lists.css";
import TelegramInit from "@/components/TelegramInit";
import AppProvider from "@/components/AppProvider";
import BottomNav from "@/components/BottomNav";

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
    { media: "(prefers-color-scheme: light)", color: "#fbf6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#17130f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz">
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