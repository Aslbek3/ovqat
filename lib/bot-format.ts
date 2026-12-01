// Bot xabarlari matni va inline tugmalar (sof funksiyalar — testlanadi)
import type { MealKey } from "./constants";
import { relativeDayLabel } from "./dates";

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
