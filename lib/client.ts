"use client";

/** JSON so'rov; xato bo'lsa serverning o'zbekcha xabari bilan Error tashlaydi */
export async function api<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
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
