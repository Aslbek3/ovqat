"use client";
import { getTg } from "./telegram";

/** Har so'rovga: Telegram initData (server HMAC bilan tekshiradi). Faqat `next dev` da soxta foydalanuvchi. */
export function authHeaders(): Record<string, string> {
  const tg = getTg();
  if (tg?.initData) return { "X-Telegram-Init-Data": tg.initData };
  if (process.env.NODE_ENV === "development") {
    try {
      const u = JSON.parse(localStorage.getItem("dev-user") ?? "null") as { id: number; name: string } | null;
      return { "X-Dev-User": `${u?.id ?? 1001}|${u?.name ?? "Dev Foydalanuvchi"}` };
    } catch {}
  }
  return {};
}

/** JSON so'rov; xato bo'lsa serverning o'zbekcha xabari bilan Error tashlaydi */
export async function api<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: { ...authHeaders(), ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? "Xatolik yuz berdi. Qayta urinib ko'ring.");
  return data as T;
}

/** Qidiruv uchun: kichik harf, turli apostroflarni bitta ko'rinishga keltirish */
export function normalize(s: string) {
  return s.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").trim();
}

export function seasonBanner(season: "qish" | "yoz" | null) {
  if (season === "qish") return "❄️ Qish — qishki taomlar ko'proq chiqadi";
  if (season === "yoz") return "☀️ Yoz — yozgi taomlar ko'proq chiqadi";
  return null;
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
