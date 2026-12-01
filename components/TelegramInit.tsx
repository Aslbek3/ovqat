"use client";
import { useEffect } from "react";
import { getTg } from "@/lib/telegram";

/**
 * Telegram ichida ochilsa: ready() + expand(), mavzu ranglarini yoqadi.
 * telegram-web-app.js o'zi --tg-theme-* CSS o'zgaruvchilarini <html> ga yozadi;
 * biz faqat html[data-tg] belgisini qo'yamiz — globals.css shu belgiga qarab Telegram ranglariga o'tadi.
 * Oddiy brauzerda hech narsa qilmaydi (prefers-color-scheme ishlaydi).
 */
export default function TelegramInit() {
  useEffect(() => {
    let tries = 0;
    let cleanup = () => {};
    const timer = setInterval(() => {
      tries++;
      const tg = getTg();
      if (!tg) {
        // Skript hali yuklanmagan bo'lishi mumkin — ~3 soniya kutamiz
        if (window.Telegram?.WebApp || tries > 30) clearInterval(timer);
        return;
      }
      clearInterval(timer);
      const root = document.documentElement;
      const applyScheme = () => {
        root.dataset.tg = "1";
        root.dataset.scheme = tg.colorScheme;
      };
      applyScheme();
      tg.ready();
      tg.expand();
      try {
        if (tg.isVersionAtLeast("6.1")) {
          tg.setHeaderColor?.("secondary_bg_color");
          tg.setBackgroundColor?.("secondary_bg_color");
        }
      } catch {}
      tg.onEvent("themeChanged", applyScheme);
      cleanup = () => tg.offEvent("themeChanged", applyScheme);
    }, 100);
    return () => {
      clearInterval(timer);
      cleanup();
    };
  }, []);
  return null;
}
