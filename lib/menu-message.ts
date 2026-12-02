// Dasturxon menyusi xabari — YAGONA shablon (bot xabari, /bugun, ulashish hammasi shu yerdan).
// Sof funksiyalar: server ham, client ham ishlatishi mumkin.
import type { MealKey } from "./constants";
import { dayMonthShortUz, dayMonthUz, weekdayShortUz } from "./dates";
import type { PlanDTO } from "./types";

const MEAL_NAME: Record<MealKey, string> = { nonushta: "Nonushta", tushlik: "Tushlik", kechki: "Kechki" };

export type MenuExtras = { drinkName?: string | null; fruitName?: string | null; dessertName?: string | null };
export type PlanTemplateInput = MenuExtras & {
  date: string;
  meal: MealKey;
  dishName: string;
  cookName?: string | null;
  groupName: string;
};

const clean = (s: string | null | undefined) => (s ?? "").trim();

/**
 * 🍽 Kechki ovqat · 2-dekabr
 *
 * 🍛 Taom: …  (+ 🍵 Ichimlik / 🍎 Meva / 🍨 Desert — faqat bor bo'lsa)
 *
 * 👩‍🍳 Ism pishiryapti   (oshpaz bo'lmasa tashlanadi)
 * — Oila menyusi
 * `now` — imzo muvofiqligi uchun (sana kalitdan olinadi, hozircha ishlatilmaydi).
 */
export function planTemplate(p: PlanTemplateInput, now?: Date): string {
  void now;
  const head = `🍽 ${MEAL_NAME[p.meal] ?? p.meal} ovqat · ${dayMonthUz(p.date)}`;
  const items = [
    ["🍛 Taom", p.dishName],
    ["🍵 Ichimlik", p.drinkName],
    ["🍎 Meva", p.fruitName],
    ["🍨 Desert", p.dessertName],
  ]
    .map(([label, v]) => [label, clean(v)] as const)
    .filter(([, v]) => v)
    .map(([label, v]) => `${label}: ${v}`);
  const blocks = [head, items.join("\n"), clean(p.cookName) ? `👩‍🍳 ${clean(p.cookName)} pishiryapti` : "", footer(p.groupName)];
  // cook va imzo orasida bo'sh qator yo'q: ularni bitta blokka birlashtiramiz
  const tail = [blocks[2], blocks[3]].filter(Boolean).join("\n");
  return [blocks[0], blocks[1], tail].filter(Boolean).join("\n\n");
}

function footer(groupName: string) {
  const g = clean(groupName);
  return g ? `— ${g} menyusi` : "";
}

export type WeekDay = MenuExtras & { date: string; dishName?: string | null };

/**
 * 🗓 Haftalik menyu · Kechki
 *
 * Du 2-dek: Osh · Ko'k choy
 * Se 3-dek: —
 * …
 *
 * — Oila menyusi
 */
export function weekTemplate(w: { groupName: string; meal?: MealKey | null; days: WeekDay[] }): string {
  const meal = w.meal && MEAL_NAME[w.meal] ? ` · ${MEAL_NAME[w.meal]}` : "";
  const lines = w.days.slice(0, 7).map((d) => {
    const parts = [d.dishName, d.drinkName, d.fruitName, d.dessertName].map(clean).filter(Boolean);
    return `${weekdayShortUz(d.date)} ${dayMonthShortUz(d.date)}: ${parts.length ? parts.join(" · ") : "—"}`;
  });
  return [`🗓 Haftalik menyu${meal}`, lines.join("\n"), footer(w.groupName)].filter(Boolean).join("\n\n");
}

/** PlanDTO (servis javobi) → shablon */
export function planTemplateFromPlanDTO(p: Pick<PlanDTO, "date" | "meal" | "dishName" | "cookName"> & Partial<Pick<PlanDTO, "drink" | "fruit" | "dessert">>, groupName: string, now?: Date): string {
  return planTemplate(
    { date: p.date, meal: p.meal, dishName: p.dishName, cookName: p.cookName, drinkName: p.drink?.name, fruitName: p.fruit?.name, dessertName: p.dessert?.name, groupName },
    now,
  );
}
