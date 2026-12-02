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

/** "Seshanba, 1-dekabr" — bosh sahifa sarlavhasi uchun */
export function longDayLabel(date = new Date()) {
  const p = tashkentParts(date);
  const wd = WEEKDAYS[p.wd] ?? "";
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${p.d}-${MONTHS[p.m - 1]}`;
}

export const isDateKey = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Kun kaliti ± n kun ("2026-12-31", 1 → "2027-01-01") */
export function addDays(key: string, n: number) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const monthKey = (date: Date) => dayKey(date).slice(0, 7);

/** Toshkent vaqti bo'yicha oyning boshi (UTC instant) */
export const monthStart = (ym: string) => new Date(`${ym}-01T00:00:00+05:00`);

export function nextMonthKey(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

/** Bot xabarlari 22:00–07:00 oralig'ida yuborilmaydi (Toshkent vaqti) */
export function isQuietHour(date = new Date()) {
  const h = tashkentParts(date).hour;
  return h >= 22 || h < 7;
}

/** "Bugun", "Ertaga" yoki "12-dekabr" */
export function relativeDayLabel(key: string, now = new Date()) {
  const today = dayKey(now);
  if (key === today) return "Bugun";
  if (key === addDays(today, 1)) return "Ertaga";
  const [, m, d] = key.split("-").map(Number);
  return `${d}-${MONTHS[m - 1]}`;
}

/** Hafta kunining nomi: "dushanba" */
export function weekdayName(key: string) {
  const names = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
  return names[new Date(`${key}T12:00:00Z`).getUTCDay()];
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

// ---- 7-bosqich: xabar shabloni uchun (faqat qo'shildi) ----

/** Oy nomi o'zbekcha: 1..12 → "yanvar" … "dekabr" */
export function monthNameUz(month: number) {
  return MONTHS[month - 1] ?? "";
}

/** "2026-12-02" → "2-dekabr" */
export function dayMonthUz(key: string) {
  const [, m, d] = key.split("-").map(Number);
  return `${d}-${monthNameUz(m)}`;
}

/** "2026-12-02" → "2-dek" (haftalik shablon uchun qisqa) */
export function dayMonthShortUz(key: string) {
  const [, m, d] = key.split("-").map(Number);
  return `${d}-${monthNameUz(m).slice(0, 3)}`;
}

/** "2026-12-02" → "Ch" (haftaning kuni, 2 harf) */
export function weekdayShortUz(key: string) {
  return ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"][new Date(`${key}T12:00:00Z`).getUTCDay()];
}
