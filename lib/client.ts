"use client";
import { TIMEZONE } from "./constants";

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

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const WEEKDAYS: Record<string, string> = {
  Sun: "yakshanba",
  Mon: "dushanba",
  Tue: "seshanba",
  Wed: "chorshanba",
  Thu: "payshanba",
  Fri: "juma",
  Sat: "shanba",
};

function parts(date: Date) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return {
    y: Number(get("year")),
    m: Number(get("month")),
    d: Number(get("day")),
    wd: get("weekday"),
    time: `${get("hour")}:${get("minute")}`,
  };
}

/** Toshkent vaqti bo'yicha kun kaliti: 2026-12-01 */
export function dayKey(date: Date) {
  const { y, m, d } = parts(date);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** "Bugun", "Kecha" yoki "28-noyabr, payshanba" (boshqa yil bo'lsa yil ham) */
export function dayLabel(date: Date, now = new Date()) {
  const key = dayKey(date);
  if (key === dayKey(now)) return "Bugun";
  if (key === dayKey(new Date(now.getTime() - 864e5))) return "Kecha";
  const p = parts(date);
  const year = p.y !== parts(now).y ? ` ${p.y}` : "";
  return `${p.d}-${MONTHS[p.m - 1]}${year}, ${WEEKDAYS[p.wd] ?? ""}`;
}

export function timeLabel(date: Date) {
  return parts(date).time;
}

export function seasonBanner(season: "qish" | "yoz" | null) {
  if (season === "qish") return "❄️ Qish mavsumi — yozgi taomlar chiqmaydi";
  if (season === "yoz") return "☀️ Yoz mavsumi — qishki taomlar chiqmaydi";
  return null;
}
