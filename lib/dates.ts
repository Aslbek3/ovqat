// Sana/vaqt yordamchilari — server va client ikkalasida ishlaydi. Hammasi Toshkent vaqti bo'yicha.
import { TIMEZONE, type MealKey } from "./constants";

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

const fmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function tashkentParts(date: Date) {
  const p = fmt.formatToParts(date);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return {
    y: Number(get("year")),
    m: Number(get("month")),
    d: Number(get("day")),
    wd: get("weekday"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    time: `${get("hour")}:${get("minute")}`,
  };
}

/** Toshkent vaqti bo'yicha kun kaliti: 2026-12-01 */
export function dayKey(date: Date) {
  const { y, m, d } = tashkentParts(date);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function yesterdayKey(now: Date) {
  return dayKey(new Date(now.getTime() - 864e5));
}

/** "Bugun", "Kecha" yoki "28-noyabr, payshanba" (boshqa yil bo'lsa yil ham) */
export function dayLabel(date: Date, now = new Date()) {
  const key = dayKey(date);
  if (key === dayKey(now)) return "Bugun";
  if (key === yesterdayKey(now)) return "Kecha";
  const p = tashkentParts(date);
  const year = p.y !== tashkentParts(now).y ? ` ${p.y}` : "";
  return `${p.d}-${MONTHS[p.m - 1]}${year}, ${WEEKDAYS[p.wd] ?? ""}`;
}

export function timeLabel(date: Date) {
  return tashkentParts(date).time;
}

/** 05:00–10:59 nonushta, 11:00–15:59 tushlik, qolgani kechki */
export function mealForHour(hour: number): MealKey {
  if (hour >= 5 && hour < 11) return "nonushta";
  if (hour >= 11 && hour < 16) return "tushlik";
  return "kechki";
}

export function mealNow(date = new Date()): MealKey {
  return mealForHour(tashkentParts(date).hour);
}
