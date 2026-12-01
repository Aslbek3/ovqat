// Reja (Plan), ovozlar va "Ovqat tayyor" (→ Tarix). Hamma so'rov actor.groupId bilan cheklanadi.
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import { MEALS, type MealKey } from "../constants";
import { addDays, dayKey, isDateKey } from "../dates";
import { planShoppingRows } from "../shopping";
import type { PlanDTO, VoterDTO } from "../types";
import { visibleDish } from "./dishes";
import { effectiveRecipe } from "./recipes";

const MEAL_ORDER = MEALS.map((m) => m.key as string);

type PlanRow = NonNullable<Awaited<ReturnType<typeof loadPlan>>>;

async function loadPlan(groupId: number, id: number) {
  return prisma.plan.findFirst({
    where: { id, groupId },
    include: {
      dish: { select: { category: true, cookTime: true } },
      cook: { select: { name: true } },
      setBy: { select: { name: true } },
      votes: { include: { member: { select: { id: true, name: true } } } },
    },
  });
}

export function toPlanDTO(p: PlanRow, viewerMemberId: number): PlanDTO {
  const voters = (v: number): VoterDTO[] => p.votes.filter((x) => x.value === v).map((x) => ({ id: x.member.id, name: x.member.name }));
  return {
    id: p.id,
    date: p.date,
    meal: p.meal as MealKey,
    dishId: p.dishId,
    dishName: p.dishName,
    category: p.dish?.category ?? null,
    cookTime: p.dish?.cookTime ?? null,
    cookId: p.cookId,
    cookName: p.cook?.name ?? null,
    setByName: p.setBy?.name ?? null,
    people: p.people,
    status: p.status === "tayyor" ? "tayyor" : "rejada",
    up: voters(1),
    down: voters(-1),
    myVote: p.votes.find((v) => v.memberId === viewerMemberId)?.value ?? 0,
  };
}

export async function getPlan(actor: Pick<Actor, "groupId" | "memberId">, id: number): Promise<PlanDTO> {
  const p = await loadPlan(actor.groupId, id);
  if (!p) throw new HttpError(404, "Reja topilmadi");
  return toPlanDTO(p, actor.memberId);
}

export async function listPlans(actor: Actor, from: unknown, to: unknown): Promise<PlanDTO[]> {
  const f = isDateKey(from) ? from : dayKey(new Date());
  const t = isDateKey(to) ? to : addDays(f, 7);
  const rows = await prisma.plan.findMany({
    where: { groupId: actor.groupId, date: { gte: f, lte: t } },
    include: {
      dish: { select: { category: true, cookTime: true } },
      cook: { select: { name: true } },
      setBy: { select: { name: true } },
      votes: { include: { member: { select: { id: true, name: true } } } },
    },
  });
  return rows
    .sort((a, b) => a.date.localeCompare(b.date) || MEAL_ORDER.indexOf(a.meal) - MEAL_ORDER.indexOf(b.meal))
    .map((p) => toPlanDTO(p, actor.memberId));
}

export type SetPlanInput = { date: unknown; meal: unknown; dishId: unknown; cookId?: unknown; people?: unknown };

/** Bozorlik qatorlarini rejadan qayta quradi (olinmaganlarini almashtiradi) */
async function rebuildShopping(groupId: number, planId: number, dishId: number, people: number) {
  await prisma.shoppingItem.deleteMany({ where: { planId, bought: false } });
  const dish = await prisma.dish.findUnique({ where: { id: dishId } });
  if (!dish) return;
  const rec = await effectiveRecipe(groupId, dish);
  const rows = planShoppingRows(rec.items, rec.servings, people);
  if (rows.length)
    await prisma.shoppingItem.createMany({ data: rows.map((r) => ({ groupId, planId, name: r.name, amount: r.amount, unit: r.unit })) });
}

/** Rejani belgilash yoki o'zgartirish (faqat oshpaz) */
export async function setPlan(actor: Actor, input: SetPlanInput) {
  assertCan(actor, "plan.write");
  const date = input.date;
  if (!isDateKey(date)) throw new HttpError(400, "Sana noto'g'ri");
  const today = dayKey(new Date());
  if (date < today) throw new HttpError(400, "O'tgan kunga reja qo'yib bo'lmaydi");
  if (date > addDays(today, 120)) throw new HttpError(400, "Sana juda uzoq");
  const meal = String(input.meal);
  if (!MEAL_ORDER.includes(meal)) throw new HttpError(400, "Mahalni tanlang");
  const dishId = Number(input.dishId);
  if (!Number.isInteger(dishId)) throw new HttpError(400, "Ovqatni tanlang");
  const dish = await visibleDish(actor, dishId);

  let cookId: number | null;
  if (input.cookId === undefined) cookId = actor.memberId;
  else if (input.cookId === null) cookId = null;
  else {
    cookId = Number(input.cookId);
    const cook = await prisma.member.findFirst({ where: { id: cookId, groupId: actor.groupId, role: "oshpaz" } });
    if (!cook) throw new HttpError(400, "Pishiruvchi shu oilaning oshpazi bo'lishi kerak");
  }

  const memberCount = await prisma.member.count({ where: { groupId: actor.groupId } });
  const people = input.people === undefined ? memberCount : Number(input.people);
  if (!Number.isInteger(people) || people < 1 || people > 20) throw new HttpError(400, "Kishi soni 1–20 bo'lsin");

  const existing = await prisma.plan.findUnique({ where: { groupId_date_meal: { groupId: actor.groupId, date, meal } } });
  if (existing?.status === "tayyor") throw new HttpError(409, "Bu mahal allaqachon tayyor bo'lgan");
  const previous = existing ? toPlanDTO((await loadPlan(actor.groupId, existing.id))!, actor.memberId) : null;

  let planId: number;
  if (existing) {
    if (existing.dishId !== dishId) await prisma.planVote.deleteMany({ where: { planId: existing.id } });
    await prisma.plan.update({
      where: { id: existing.id },
      data: { dishId, dishName: dish.name, cookId, people, setById: actor.memberId },
    });
    planId = existing.id;
  } else {
    const created = await prisma.plan.create({
      data: { groupId: actor.groupId, date, meal, dishId, dishName: dish.name, cookId, people, setById: actor.memberId },
    });
    planId = created.id;
  }
  await rebuildShopping(actor.groupId, planId, dishId, people);
  const plan = await getPlan(actor, planId);
  return { plan, previous, kind: (existing ? "changed" : "new") as "new" | "changed" };
}

/** Haftalik menyuni saqlash: har kun o'z sanasida reja bo'ladi. Tayyor bo'lgan kunlar o'tkazib yuboriladi. */
export async function saveWeek(actor: Actor, meal: unknown, days: unknown) {
  assertCan(actor, "menu.write");
  if (!Array.isArray(days) || days.length === 0 || days.length > 14) throw new HttpError(400, "Menyu bo'sh");
  const results: { date: string; planId: number | null; kind: "new" | "changed" | "skipped" }[] = [];
  for (const d of days as { date?: unknown; dishId?: unknown }[]) {
    try {
      const r = await setPlan(actor, { date: d.date, meal, dishId: d.dishId });
      results.push({ date: r.plan.date, planId: r.plan.id, kind: r.kind });
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) results.push({ date: String(d.date), planId: null, kind: "skipped" });
      else throw e;
    }
  }
  return results;
}

export async function deletePlan(actor: Actor, id: number) {
  assertCan(actor, "plan.write");
  const p = await prisma.plan.findFirst({ where: { id, groupId: actor.groupId } });
  if (!p) throw new HttpError(404, "Reja topilmadi");
  await prisma.shoppingItem.deleteMany({ where: { planId: id, bought: false } });
  await prisma.plan.delete({ where: { id } });
}

/** "Ovqat tayyor 🍽" — reja tarixga yoziladi, shu ovqatga "xohlayman"lar bajarilgan bo'ladi */
export async function markReady(actor: Actor, id: number) {
  assertCan(actor, "ready");
  const p = await prisma.plan.findFirst({ where: { id, groupId: actor.groupId } });
  if (!p) throw new HttpError(404, "Reja topilmadi");
  if (p.status === "tayyor") throw new HttpError(409, "Bu ovqat allaqachon tayyor deb belgilangan");
  const now = new Date();
  await prisma.$transaction([
    prisma.plan.update({ where: { id }, data: { status: "tayyor" } }),
    // Ovqat pishdi — shu rejaning hali olinmagan masalliqlari ro'yxatda qolib ketmasin
    prisma.shoppingItem.deleteMany({ where: { planId: id, bought: false } }),
    prisma.history.create({
      data: { groupId: actor.groupId, dishId: p.dishId, dishName: p.dishName, cookedAt: now, memberId: p.cookId ?? actor.memberId },
    }),
    ...(p.dishId
      ? [prisma.wish.updateMany({ where: { groupId: actor.groupId, dishId: p.dishId, doneAt: null }, data: { doneAt: now } })]
      : []),
  ]);
  return getPlan(actor, id);
}

/**
 * 👍/👎. Ilova ham, bot ham shu funksiyani ishlatadi.
 * Bir xil tugma qayta bosilsa — ovoz bekor qilinadi.
 */
export async function castVote(who: { memberId: number; groupId: number }, planId: number, value: number) {
  if (value !== 1 && value !== -1) throw new HttpError(400, "Ovoz noto'g'ri");
  const plan = await prisma.plan.findFirst({ where: { id: planId, groupId: who.groupId } });
  if (!plan) throw new HttpError(404, "Reja topilmadi");
  const existing = await prisma.planVote.findUnique({ where: { planId_memberId: { planId, memberId: who.memberId } } });
  if (existing && existing.value === value) await prisma.planVote.delete({ where: { id: existing.id } });
  else
    await prisma.planVote.upsert({
      where: { planId_memberId: { planId, memberId: who.memberId } },
      update: { value },
      create: { planId, memberId: who.memberId, value },
    });
  return getPlan(who, planId);
}
