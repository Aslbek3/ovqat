// Random tanlash: bazadan OILA kontekstini yig'ib, sof mantiqqa (pick-core) beradi
import { prisma } from "./db";
import { currentSeason } from "./constants";
import { addDays, dayKey, yesterdayKey } from "./dates";
import { assertCan, type Actor } from "./access";
import { choose, generateWeek, type PickContext, type PickRequest, type PickResponse } from "./pick-core";
import { listDishes } from "./services/dishes";

/** Oila tarixi, a'zolarning ❤️/🚫 belgilari va "xohlayman"lari bo'yicha kontekst */
export async function buildContext(groupId: number, now = new Date()): Promise<PickContext> {
  const [last, recent, memberCount, prefs, wishes] = await Promise.all([
    prisma.history.groupBy({ by: ["dishId"], _max: { cookedAt: true }, where: { groupId, dishId: { not: null } } }),
    prisma.history.findMany({
      where: { groupId, cookedAt: { gte: new Date(now.getTime() - 3 * 864e5) } },
      include: { dish: { select: { category: true } } },
    }),
    prisma.member.count({ where: { groupId } }),
    prisma.memberDishPref.findMany({
      where: { member: { groupId }, OR: [{ isFavorite: true }, { isHidden: true }] },
      include: { member: { select: { name: true } } },
    }),
    prisma.wish.findMany({ where: { groupId, doneAt: null }, include: { member: { select: { name: true } } } }),
  ]);
  const lastCooked = new Map<number, Date>();
  for (const r of last) if (r.dishId && r._max.cookedAt) lastCooked.set(r.dishId, r._max.cookedAt);

  const yKey = yesterdayKey(now);
  const yesterdayCategories = new Set(recent.filter((h) => h.dish && dayKey(h.cookedAt) === yKey).map((h) => h.dish!.category));

  const favCounts = new Map<number, number>();
  const dislikers = new Map<number, string[]>();
  for (const p of prefs) {
    if (p.isFavorite) favCounts.set(p.dishId, (favCounts.get(p.dishId) ?? 0) + 1);
    if (p.isHidden) dislikers.set(p.dishId, [...(dislikers.get(p.dishId) ?? []), p.member.name]);
  }
  const wished = new Map<number, string[]>();
  for (const w of wishes) wished.set(w.dishId, [...(wished.get(w.dishId) ?? []), w.member.name]);

  return { now, season: currentSeason(now), lastCooked, yesterdayCategories, memberCount, favCounts, dislikers, wished };
}

/** Tanlash — a'zo ham ko'ra oladi (botdagi /ovqat); rejaga qo'shish alohida ruxsat bilan */
export async function pickDishFor(actor: Actor, req: PickRequest): Promise<PickResponse> {
  const [all, ctx] = await Promise.all([listDishes(actor), buildContext(actor.groupId)]);
  return choose(all, req, ctx);
}

/** Tanlash ekrani — faqat oshpaz */
export async function pickDish(actor: Actor, req: PickRequest): Promise<PickResponse> {
  assertCan(actor, "pick");
  return pickDishFor(actor, req);
}

/** 7 kunlik menyu (oshpaz uchun): hafta ichida takrorlanmaydi */
export async function generateWeekMenu(actor: Actor, meal: string, start?: string) {
  assertCan(actor, "menu.write");
  const first = start && /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : dayKey(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const [all, ctx] = await Promise.all([listDishes(actor), buildContext(actor.groupId)]);
  const req: PickRequest = { meals: [meal], categories: [], maxTime: null, have: [], light: false, cheap: false, meat: null, ignoreRecent: false, exclude: [] };
  return generateWeek(all, req, ctx, days);
}
