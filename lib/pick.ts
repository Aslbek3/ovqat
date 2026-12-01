// Random tanlash: bazadan kontekstni yig'adi va sof mantiqqa (pick-core) beradi
import { prisma } from "./db";
import { currentSeason } from "./constants";
import { dayKey, yesterdayKey } from "./dates";
import { getAllDishes } from "./dishes";
import { choose, type PickContext, type PickRequest, type PickResponse } from "./pick-core";

export async function buildContext(now = new Date()): Promise<PickContext> {
  const [last, recent] = await Promise.all([
    prisma.history.groupBy({ by: ["dishId"], _max: { cookedAt: true }, where: { dishId: { not: null } } }),
    // Kechagi ovqatlarni topish uchun oxirgi 3 kun yetarli
    prisma.history.findMany({
      where: { cookedAt: { gte: new Date(now.getTime() - 3 * 864e5) } },
      include: { dish: { select: { category: true } } },
    }),
  ]);
  const lastCooked = new Map<number, Date>();
  for (const r of last) if (r.dishId && r._max.cookedAt) lastCooked.set(r.dishId, r._max.cookedAt);

  const yKey = yesterdayKey(now);
  const yesterdayCategories = new Set(
    recent.filter((h) => h.dish && dayKey(h.cookedAt) === yKey).map((h) => h.dish!.category),
  );
  return { now, season: currentSeason(now), lastCooked, yesterdayCategories };
}

export async function pickDish(req: PickRequest): Promise<PickResponse> {
  const [all, ctx] = await Promise.all([getAllDishes(), buildContext()]);
  return choose(all, req, ctx);
}
