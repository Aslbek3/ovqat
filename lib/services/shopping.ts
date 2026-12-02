// Bozorlik ro'yxati (oila uchun umumiy) va "Men buni xohlayman"
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import { UNITS, NO_AMOUNT_UNIT } from "../recipe";
import { mergeShopping } from "../shopping";
import type { ShopItemDTO, WishDTO } from "../types";
import { EXTRA_KEYS, type CategoryKey } from "../constants";
import { visibleDish } from "./dishes";
import { addFromBought } from "./pantry";

export async function getShopping(actor: Actor): Promise<ShopItemDTO[]> {
  const rows = await prisma.shoppingItem.findMany({
    where: { groupId: actor.groupId },
    include: { boughtBy: { select: { name: true } } },
    orderBy: { id: "asc" },
  });
  return mergeShopping(rows.map((r) => ({ id: r.id, name: r.name, amount: r.amount, unit: r.unit, bought: r.bought, boughtByName: r.boughtBy?.name })));
}

export async function addShoppingManual(actor: Actor, body: { name?: unknown; amount?: unknown; unit?: unknown }) {
  assertCan(actor, "shopping.manage");
  const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 60) throw new HttpError(400, "Nomi 1–60 belgi bo'lsin");
  const unit = body.unit === undefined || body.unit === "" ? NO_AMOUNT_UNIT : String(body.unit);
  if (!(UNITS as readonly string[]).includes(unit)) throw new HttpError(400, "Birlik noto'g'ri");
  let amount: number | null = null;
  if (unit !== NO_AMOUNT_UNIT) {
    amount = Number(String(body.amount ?? "").replace(",", "."));
    if (!(amount > 0) || amount > 100000) throw new HttpError(400, "Miqdorni kiriting");
  }
  await prisma.shoppingItem.create({ data: { groupId: actor.groupId, name, amount, unit } });
}

const idList = (v: unknown) => {
  const ids = Array.isArray(v) ? v.map(Number).filter((n) => Number.isInteger(n) && n > 0) : [];
  if (ids.length === 0 || ids.length > 200) throw new HttpError(400, "Noto'g'ri ro'yxat");
  return ids;
};

/** "Olindi — Sardor" (har qanday a'zo) */
export async function markBought(actor: Actor, ids: unknown, bought: unknown) {
  const list = idList(ids);
  const value = bought === true;
  await prisma.shoppingItem.updateMany({
    where: { id: { in: list }, groupId: actor.groupId },
    data: value ? { bought: true, boughtById: actor.memberId, boughtAt: new Date() } : { bought: false, boughtById: null, boughtAt: null },
  });
  // Olingan masalliq uydagi mahsulotlar ro'yxatiga ham tushadi
  if (value) await addFromBought(actor.groupId, list);
}

export async function clearBought(actor: Actor) {
  assertCan(actor, "shopping.manage");
  const r = await prisma.shoppingItem.deleteMany({ where: { groupId: actor.groupId, bought: true } });
  return r.count;
}

export async function removeShoppingItems(actor: Actor, ids: unknown) {
  assertCan(actor, "shopping.manage");
  await prisma.shoppingItem.deleteMany({ where: { id: { in: idList(ids) }, groupId: actor.groupId } });
}

// ---------------- "Men buni xohlayman" ----------------

export async function addWish(actor: Actor, dishId: number) {
  const dish = await visibleDish(actor, dishId);
  const key = { groupId_dishId_memberId: { groupId: actor.groupId, dishId, memberId: actor.memberId } };
  const existing = await prisma.wish.findUnique({ where: key });
  if (existing && existing.doneAt === null) return { created: false, dishName: dish.name };
  await prisma.wish.upsert({
    where: key,
    update: { doneAt: null, createdAt: new Date() },
    create: { groupId: actor.groupId, dishId, memberId: actor.memberId },
  });
  return { created: true, dishName: dish.name };
}

export async function removeWish(actor: Actor, dishId: number) {
  await prisma.wish.deleteMany({ where: { groupId: actor.groupId, dishId, memberId: actor.memberId, doneAt: null } });
}

/** Bajarilmagan so'rovlar, ovqat bo'yicha guruhlangan */
export async function listWishes(actor: Actor): Promise<WishDTO[]> {
  const rows = await prisma.wish.findMany({
    where: { groupId: actor.groupId, doneAt: null, dish: { category: { notIn: EXTRA_KEYS } } },
    include: { dish: true, member: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const map = new Map<number, WishDTO>();
  for (const w of rows) {
    const cur = map.get(w.dishId) ?? {
      dishId: w.dishId,
      dishName: w.dish.name,
      category: w.dish.category as CategoryKey,
      cookTime: w.dish.cookTime,
      members: [],
      mine: false,
    };
    cur.members.push({ id: w.member.id, name: w.member.name });
    if (w.memberId === actor.memberId) cur.mine = true;
    map.set(w.dishId, cur);
  }
  return [...map.values()];
}
