// 🔄 Qo'shimcha taklifi: nomzodlar, so'nggi 3 kun, a'zolar belgilari va so'rovlarni yig'ib, lib/extras-rules.ts ga beradi.
// Prisma'dan to'g'ridan-to'g'ri o'qiydi (extras servislariga bog'lanmaydi).
import { prisma } from "../db";
import { HttpError } from "../auth";
import type { Actor } from "../access";
import { EXTRA_KINDS, MEALS, type ExtraKind } from "../constants";
import type { ExtraDTO } from "../types";
import { addDays, dayKey, isDateKey, mealNow } from "../dates";
import { suggestExtras, EXTRA_WEIGHTS, type ExtraCandidate } from "../extras-rules";
import { visibleDish } from "./dishes";

export type SuggestBody = {
  dishId?: unknown;
  meal?: unknown;
  date?: unknown;
  kinds?: unknown;
  exclude?: unknown;
};
export type ExtrasSuggestion = { ichimlik: ExtraDTO | null; meva: ExtraDTO | null; desert: ExtraDTO | null };

const ALL_KINDS = EXTRA_KINDS.map((k) => k.key) as ExtraKind[];
const nums = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter((n) => Number.isInteger(n)) : []);

/** "2026-12-01" -> o'sha kun Toshkent peshin vaqti (oy/mavsum uchun) */
const noonOf = (key: string) => new Date(`${key}T12:00:00+05:00`);
const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5);

export async function suggestExtrasFor(actor: Actor, body: SuggestBody): Promise<ExtrasSuggestion> {
  const dishId = Number(body.dishId);
  if (!Number.isInteger(dishId)) throw new HttpError(400, "Ovqatni tanlang");
  const main = await visibleDish(actor, dishId);
  if ((ALL_KINDS as string[]).includes(main.category)) throw new HttpError(400, "Asosiy ovqatni tanlang");

  const meal = typeof body.meal === "string" && MEALS.some((m) => m.key === body.meal) ? (body.meal as string) : mealNow();
  const dateKey = body.date === undefined || body.date === null ? dayKey(new Date()) : body.date;
  if (!isDateKey(dateKey)) throw new HttpError(400, "Sana noto'g'ri");
  const kinds = Array.isArray(body.kinds) ? ALL_KINDS.filter((k) => (body.kinds as unknown[]).includes(k)) : ALL_KINDS;
  const ex = (body.exclude && typeof body.exclude === "object" ? body.exclude : {}) as Record<string, unknown>;
  const exclude = [...nums(ex.ichimlik), ...nums(ex.meva), ...nums(ex.desert)];

  const from = addDays(dateKey, -EXTRA_WEIGHTS.recentDays);
  const [rows, plans, members, wishes] = await Promise.all([
    prisma.dish.findMany({
      where: { category: { in: kinds }, OR: [{ groupId: null }, { groupId: actor.groupId }] },
      select: { id: true, name: true, category: true, season: true, priceLevel: true, emoji: true, groupId: true },
    }),
    prisma.plan.findMany({
      where: { groupId: actor.groupId, date: { gte: from, lte: dateKey } },
      select: { date: true, meal: true, drinkId: true, fruitId: true, dessertId: true },
    }),
    prisma.member.findMany({ where: { groupId: actor.groupId }, select: { id: true, name: true } }),
    prisma.wish.findMany({ where: { groupId: actor.groupId, doneAt: null }, select: { dishId: true, memberId: true } }),
  ]);
  const memberIds = members.map((m) => m.id);
  const prefs = await prisma.memberDishPref.findMany({
    where: { memberId: { in: memberIds }, dishId: { in: rows.map((r) => r.id) } },
    select: { memberId: true, dishId: true, isFavorite: true, isHidden: true },
  });

  // So'nggi 3 kun (aynan shu kun+mahal rejasi — o'zi — hisobga olinmaydi)
  const recentDaysAgo = new Map<number, number>();
  for (const p of plans) {
    if (p.date === dateKey && p.meal === meal) continue;
    const ago = dayDiff(p.date, dateKey);
    for (const id of [p.drinkId, p.fruitId, p.dessertId]) {
      if (id == null) continue;
      const prev = recentDaysAgo.get(id);
      if (prev === undefined || ago < prev) recentDaysAgo.set(id, ago);
    }
  }

  const rowIds = new Set(rows.map((r) => r.id));
  const hiddenIds = new Set(prefs.filter((p) => p.isHidden).map((p) => p.dishId));
  const favoriteIds = new Set(prefs.filter((p) => p.isFavorite).map((p) => p.dishId));
  const wantedIds = new Set(wishes.filter((w) => rowIds.has(w.dishId)).map((w) => w.dishId));

  const candidates: (ExtraCandidate & { row: (typeof rows)[number] })[] = rows.map((r) => ({
    id: r.id,
    kind: r.category as ExtraKind,
    name: r.name,
    season: r.season,
    priceLevel: r.priceLevel,
    row: r,
  }));

  const picked = suggestExtras({
    main: { name: main.name, category: main.category, ingredients: main.ingredients.map((i) => i.name), priceLevel: main.priceLevel },
    meal,
    date: noonOf(dateKey),
    candidates,
    recentDaysAgo,
    hiddenIds,
    favoriteIds,
    wantedIds,
    exclude,
    kinds,
  });

  const myHidden = new Set(prefs.filter((p) => p.memberId === actor.memberId && p.isHidden).map((p) => p.dishId));
  const myFav = new Set(prefs.filter((p) => p.memberId === actor.memberId && p.isFavorite).map((p) => p.dishId));
  const nameOf = new Map(members.map((m) => [m.id, m.name]));
  const toDTO = (c: (typeof candidates)[number] | null): ExtraDTO | null => {
    if (!c) return null;
    const r = c.row;
    const wishers = wishes.filter((w) => w.dishId === r.id);
    return {
      id: r.id,
      name: r.name,
      kind: r.category as ExtraKind,
      emoji: r.emoji,
      season: r.season as ExtraDTO["season"],
      priceLevel: (r.priceLevel >= 1 && r.priceLevel <= 3 ? r.priceLevel : 2) as ExtraDTO["priceLevel"],
      isOwn: r.groupId !== null,
      isFavorite: myFav.has(r.id),
      isHidden: myHidden.has(r.id),
      wantedBy: wishers.map((w) => nameOf.get(w.memberId)).filter((n): n is string => !!n),
      wishedByMe: wishers.some((w) => w.memberId === actor.memberId),
    };
  };
  return { ichimlik: toDTO(picked.ichimlik), meva: toDTO(picked.meva), desert: toDTO(picked.desert) };
}
