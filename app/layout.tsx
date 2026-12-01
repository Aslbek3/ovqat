import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import TelegramInit from "@/components/TelegramInit";
import BottomNav from "@/components/BottomNav";

export const metadata: Metadata = {
  title: "Ovqat tanla",
  description: "Bugun nima ovqat qilishni tanlab beradi",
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
        <main className="app">{children}</main>
        <BottomNav />
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
