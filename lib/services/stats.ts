// Oylik statistika va tarix (oddiy hisob-kitob, kutubxonasiz)
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import { monthKey, monthStart, nextMonthKey } from "../dates";
import type { HistoryDTO, StatsDTO } from "../types";
import { isExtraCategory, type CategoryKey } from "../constants";

const top = <T extends { count: number }>(rows: T[], n = 10) => rows.sort((a, b) => b.count - a.count).slice(0, n);

export async function monthStats(actor: Actor, month?: unknown): Promise<StatsDTO> {
  const ym = typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : monthKey(new Date());
  const from = monthStart(ym);
  const to = monthStart(nextMonthKey(ym));
  const [allHistory, votes] = await Promise.all([
    prisma.history.findMany({
      where: { groupId: actor.groupId, cookedAt: { gte: from, lt: to } },
      include: { dish: { select: { category: true } }, member: { select: { name: true } } },
    }),
    prisma.planVote.findMany({
      where: { value: 1, plan: { groupId: actor.groupId, date: { startsWith: ym } } },
      include: { plan: { select: { dishName: true } } },
    }),
  ]);
  // Qo'shimchalar (ichimlik/meva/desert) statistikaga kirmaydi
  const history = allHistory.filter((h) => !h.dish || !isExtraCategory(h.dish.category));
  const count = (keys: string[]) => {
    const m = new Map<string, number>();
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].map(([name, count]) => ({ name, count }));
  };
  return {
    month: ym,
    total: history.length,
    topDishes: top(count(history.map((h) => h.dishName))),
    categories: top(count(history.map((h) => h.dish?.category ?? "boshqa")).map((r) => ({ category: r.name, count: r.count }))),
    cooks: top(count(history.map((h) => h.member?.name ?? "Noma'lum")), 20),
    mostLiked: count(votes.map((v) => v.plan.dishName))
      .map((r) => ({ name: r.name, ups: r.count, count: r.count }))
      .sort((a, b) => b.ups - a.ups)
      .slice(0, 5)
      .map(({ name, ups }) => ({ name, ups })),
  };
}

export async function listHistory(actor: Actor): Promise<HistoryDTO[]> {
  const rows = await prisma.history.findMany({
    where: { groupId: actor.groupId },
    orderBy: { cookedAt: "desc" },
    take: 500,
    include: { dish: { select: { category: true } }, member: { select: { name: true } } },
  });
  return rows
    .filter((r) => !r.dish || !isExtraCategory(r.dish.category))
    .map((r) => ({
    id: r.id,
    dishId: r.dishId,
    dishName: r.dishName,
    category: (r.dish?.category as CategoryKey) ?? null,
    cookName: r.member?.name ?? null,
    cookedAt: r.cookedAt.toISOString(),
  }));
}

export async function deleteHistory(actor: Actor, id: number) {
  assertCan(actor, "history.delete");
  const row = await prisma.history.findFirst({ where: { id, groupId: actor.groupId } });
  if (!row) throw new HttpError(404, "Yozuv topilmadi");
  await prisma.history.delete({ where: { id } });
}
