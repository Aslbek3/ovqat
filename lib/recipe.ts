// Retsept: birliklar, miqdorni qayta hisoblash va chiroyli yaxlitlash, validatsiya.
// Server va client ikkalasida ishlaydi (sof funksiyalar — tests/recipe.test.ts).

export const UNITS = [
  "g",
  "ml",
  "dona",
  "tish",
  "bosh",
  "bo'lak",
  "bog'",
  "osh qoshiq",
  "choy qoshiq",
  "stakan",
  "chimdim",
  "ta'bga ko'ra",
] as const;

export const NO_AMOUNT_UNIT = "ta'bga ko'ra";
export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 10;

/** Butun son bo'lishi kerak: 0.5 dona tuxum emas, 1 dona */
const COUNT_UNITS = new Set(["dona", "tish", "bosh", "bo'lak", "chimdim"]);
/** Yarimtalik mumkin: ½ osh qoshiq */
const HALF_UNITS = new Set(["bog'", "osh qoshiq", "choy qoshiq", "stakan"]);
/** Gramm / millilitr — o'lchamiga qarab qadam bilan yaxlitlanadi */
const METRIC_UNITS = new Set(["g", "ml"]);

export type RecipeItem = { id?: number; name: string; amount: number | null; unit: string };
export type RecipeStepT = { id?: number; text: string; minutes: number | null };

/** Chiroyli yaxlitlash (birlikka qarab) */
export function roundNice(value: number, unit: string): number {
  if (!(value > 0)) return 0;
  if (COUNT_UNITS.has(unit)) return Math.max(1, Math.round(value));
  if (HALF_UNITS.has(unit)) return Math.max(0.5, Math.round(value * 2) / 2);
  if (METRIC_UNITS.has(unit)) {
    const step = value < 10 ? 1 : value < 100 ? 5 : value < 1000 ? 10 : 50;
    return Math.max(step, Math.round(value / step) * step);
  }
  return Math.max(0.1, Math.round(value * 10) / 10);
}

/** `from` kishilik miqdorni `to` kishiga qayta hisoblaydi. null = ta'bga ko'ra */
export function scaleAmount(amount: number | null, unit: string, from: number, to: number): number | null {
  if (amount === null || unit === NO_AMOUNT_UNIT) return null;
  if (from === to) return amount;
  return roundNice((amount * to) / from, unit);
}

function num(v: number): string {
  return String(Math.round(v * 100) / 100).replace(".", ",");
}

/** 1.5 → "1½", 0.5 → "½" */
function withHalf(v: number): string {
  const whole = Math.floor(v);
  const half = Math.abs(v - whole - 0.5) < 1e-9;
  if (half) return whole === 0 ? "½" : `${whole}½`;
  return num(v);
}

/** Ko'rsatish uchun: "450 g", "1,25 kg", "2,5 l", "1½ osh qoshiq", "ta'bga ko'ra" */
export function formatAmount(amount: number | null, unit: string): string {
  if (amount === null || unit === NO_AMOUNT_UNIT) return NO_AMOUNT_UNIT;
  if (unit === "g" && amount >= 1000) return `${num(amount / 1000)} kg`;
  if (unit === "ml" && amount >= 1000) return `${num(amount / 1000)} l`;
  return `${withHalf(amount)} ${unit}`;
}

export function clampServings(n: number) {
  return Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, Math.round(n) || 4));
}

/** Retsept formasini tekshiradi. Bo'sh qatorlar tashlab yuboriladi. */
export function parseRecipeInput(body: unknown):
  | { ok: true; data: { servings: number; items: RecipeItem[]; steps: RecipeStepT[] } }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Noto'g'ri so'rov" };
  const b = body as Record<string, unknown>;
  const servings = Number(b.servings);
  if (!Number.isInteger(servings) || servings < MIN_SERVINGS || servings > MAX_SERVINGS)
    return { ok: false, error: `Porsiya ${MIN_SERVINGS}–${MAX_SERVINGS} kishi bo'lsin` };

  const rawItems = Array.isArray(b.items) ? b.items : [];
  const items: RecipeItem[] = [];
  for (const r of rawItems) {
    const o = (r ?? {}) as Record<string, unknown>;
    const name = String(o.name ?? "").trim().replace(/\s+/g, " ");
    if (!name) continue;
    if (name.length > 80) return { ok: false, error: `Masalliq nomi juda uzun: "${name.slice(0, 20)}…"` };
    const unit = String(o.unit ?? "");
    if (!(UNITS as readonly string[]).includes(unit)) return { ok: false, error: `"${name}": birlikni tanlang` };
    let amount: number | null = null;
    if (unit !== NO_AMOUNT_UNIT) {
      amount = Number(String(o.amount ?? "").replace(",", "."));
      if (!(amount > 0) || amount > 100000) return { ok: false, error: `"${name}": miqdorni kiriting` };
    }
    items.push({ name, amount, unit });
  }

  const rawSteps = Array.isArray(b.steps) ? b.steps : [];
  const steps: RecipeStepT[] = [];
  for (const r of rawSteps) {
    const o = (r ?? {}) as Record<string, unknown>;
    const text = String(o.text ?? "").trim();
    if (!text) continue;
    if (text.length > 600) return { ok: false, error: `${steps.length + 1}-qadam juda uzun` };
    let minutes: number | null = null;
    if (o.minutes !== null && o.minutes !== undefined && o.minutes !== "") {
      minutes = Number(o.minutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600)
        return { ok: false, error: `${steps.length + 1}-qadam: daqiqa 1–600 bo'lsin` };
    }
    steps.push({ text, minutes });
  }
  if (items.length > 50 || steps.length > 30) return { ok: false, error: "Retsept juda katta" };
  return { ok: true, data: { servings, items, steps } };
}

export function youtubeSearchUrl(dishName: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${dishName} retsept`)}`;
}
