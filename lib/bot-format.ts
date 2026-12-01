// Bot xabarlari matni va inline tugmalar (sof funksiyalar — testlanadi)
import type { MealKey } from "./constants";
import { relativeDayLabel } from "./dates";
import { priceOf } from "./constants";
import { formatAmount } from "./recipe";
import type { ShopItemDTO } from "./types";

export type InlineButton = { text: string; callback_data?: string; url?: string; web_app?: { url: string } };
export type InlineKeyboard = { inline_keyboard: InlineButton[][] };

const MEAL_PHRASE: Record<MealKey, string> = { nonushta: "nonushta", tushlik: "tushlik", kechki: "kechki ovqat" };

export function planMessage(
  p: { date: string; meal: MealKey; dishName: string; cookName: string | null },
  kind: "new" | "changed",
  now = new Date(),
): string {
  const lines = [`🍽 ${relativeDayLabel(p.date, now)} ${MEAL_PHRASE[p.meal]}: ${p.dishName}`];
  if (p.cookName) lines.push(`👩‍🍳 ${p.cookName} pishiryapti`);
  return (kind === "changed" ? "🔁 Reja o'zgardi\n" : "") + lines.join("\n");
}

export function readyMessage(dishName: string) {
  return `🍽 Ovqat tayyor — ${dishName}\nDasturxonga!`;
}

export function wishMessage(who: string, dishName: string) {
  return `🙋 ${who} «${dishName}»ni xohlayapti`;
}

export function newMemberMessage(who: string) {
  return `👋 ${who} oilaga qo'shildi`;
}

/** callback_data: "v:<planId>:<1|-1>" (Telegram chegarasi — 64 bayt) */
export const voteData = (planId: number, value: 1 | -1) => `v:${planId}:${value}`;

export function parseVoteData(data: unknown): { planId: number; value: 1 | -1 } | null {
  const m = /^v:(\d{1,12}):(1|-1)$/.exec(String(data ?? ""));
  return m ? { planId: Number(m[1]), value: Number(m[2]) as 1 | -1 } : null;
}

/** 👍 n  👎 m  +  "Ochish" tugmasi */
export function voteKeyboard(planId: number, up: number, down: number, openUrl: string | null): InlineKeyboard {
  const rows: InlineButton[][] = [
    [
      { text: `👍 ${up}`, callback_data: voteData(planId, 1) },
      { text: `👎 ${down}`, callback_data: voteData(planId, -1) },
    ],
  ];
  if (openUrl) rows.push([{ text: "🍽 Ochish", url: openUrl }]);
  return { inline_keyboard: rows };
}

export function openKeyboard(appUrl: string): InlineKeyboard {
  return { inline_keyboard: [[{ text: "🍽 Ochish", web_app: { url: appUrl } }]] };
}

// ---------------- Chat buyruqlari (/ovqat, /bugun, /bozorlik, /qidir) ----------------

export const MEAL_BUTTONS: { key: MealKey; text: string }[] = [
  { key: "nonushta", text: "🌅 Nonushta" },
  { key: "tushlik", text: "☀️ Tushlik" },
  { key: "kechki", text: "🌙 Kechki" },
];

/** 🍽 Mastava / ⏱ 60 daq · 👥 4 kishi · 💰 O'rtacha / ⚠️ Sardor yemaydi */
export function dishCardText(d: { name: string; cookTime: number; servings: number; priceLevel: number; dislikedBy?: string[]; wantedBy?: string[] }): string {
  const lines = [`🍽 ${d.name}`, `⏱ ${d.cookTime} daq · 👥 ${d.servings} kishi · ${priceOf(d.priceLevel).emoji.slice(0, 2)} ${priceOf(d.priceLevel).label}`];
  if (d.dislikedBy?.length) lines.push(`⚠️ ${d.dislikedBy.join(", ")} yemaydi`);
  if (d.wantedBy?.length) lines.push(`🙋 ${d.wantedBy.join(", ")} xohlagan`);
  return lines.join("\n");
}

/** "Boshqasi" tugmasi ko'rsatilganlarni eslab qoladi (callback_data ≤ 64 bayt) */
export function nextData(exclude: number[]): string {
  let ids = exclude.slice(-12);
  while (ids.length > 1 && Buffer.byteLength(`n:${ids.join(".")}`) > 60) ids = ids.slice(1);
  return `n:${ids.join(".")}`;
}

export function parseIdList(s: string): number[] {
  return s.split(".").map(Number).filter((n) => Number.isInteger(n) && n > 0);
}

export function dishCardKeyboard(dishId: number, isCook: boolean, exclude: number[]): InlineKeyboard {
  const rows: InlineButton[][] = [
    [
      { text: "📖 Retsept", callback_data: `r:${dishId}` },
      { text: "🔄 Boshqasi", callback_data: nextData([...exclude.filter((x) => x !== dishId), dishId]) },
    ],
  ];
  if (isCook) rows.push([{ text: "✅ Rejaga", callback_data: `p:${dishId}` }]);
  return { inline_keyboard: rows };
}

export function mealKeyboard(dishId: number): InlineKeyboard {
  return { inline_keyboard: [MEAL_BUTTONS.map((m) => ({ text: m.text, callback_data: `m:${dishId}:${m.key}` })), [{ text: "⬅️ Orqaga", callback_data: `c:${dishId}` }]] };
}

export const TG_TEXT_LIMIT = 4096;

/** Retsept matni; uzun bo'lsa qisqartiriladi (`truncated` = "To'liq" tugmasi kerak) */
export function recipeText(
  r: { name: string; servings: number; items: { name: string; amount: number | null; unit: string }[]; steps: { text: string; minutes: number | null }[] },
  max = 3800,
): { text: string; truncated: boolean } {
  const head = [`📖 ${r.name} (${r.servings} kishilik)`];
  if (r.items.length) head.push("", "Masalliqlar:", ...r.items.map((i) => `• ${i.name} — ${formatAmount(i.amount, i.unit)}`));
  let text = head.join("\n");
  if (text.length > max) return { text: text.slice(0, max - 1) + "…", truncated: true };
  if (r.steps.length === 0) return { text: r.items.length ? text : `${text}\n\nRetsept hali yo'q.`, truncated: false };
  text += "\n\nTayyorlash:";
  let truncated = false;
  for (const [i, s] of r.steps.entries()) {
    const line = `\n${i + 1}. ${s.text}${s.minutes ? ` (⏱ ${s.minutes} daq)` : ""}`;
    if (text.length + line.length > max) {
      truncated = true;
      break;
    }
    text += line;
  }
  if (truncated) text += "\n…";
  return { text, truncated };
}

/** Bozorlik: olinmaganlar tugma bo'ladi, bosilsa "olindi" */
export function shoppingView(items: ShopItemDTO[], openUrl: string | null, limit = 30): { text: string; keyboard: InlineKeyboard } {
  const todo = items.filter((i) => !i.bought);
  const bought = items.length - todo.length;
  const rows: InlineButton[][] = todo.slice(0, limit).map((i) => ({
    text: `☐ ${i.name} — ${formatAmount(i.amount, i.unit)}`.slice(0, 60),
    callback_data: `b:${i.ids.slice(0, 6).join(".")}`,
  })).map((b) => [b]);
  if (todo.length > limit) rows.push([{ text: `… yana ${todo.length - limit} ta — ilovada`, ...(openUrl ? { url: openUrl } : { callback_data: "noop" }) }]);
  const text = todo.length === 0 ? `🛒 Bozorlik ro'yxati bo'sh ✅${bought ? ` (${bought} ta olingan)` : ""}` : `🛒 Bozorlik: ${todo.length} ta qoldi${bought ? `, ${bought} ta olingan` : ""}\nOlingan masalliqni bosing:`;
  return { text, keyboard: { inline_keyboard: rows } };
}