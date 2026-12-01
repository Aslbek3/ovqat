// Uydagi mahsulotlar (oila uchun umumiy, saqlanadigan)
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import { tagsForItem } from "../pantry";
import { visibleDish } from "./dishes";

export async function getPantry(actor: Pick<Actor, "groupId">): Promise<number[]> {
  const rows = await prisma.pantryItem.findMany({ where: { groupId: actor.groupId }, select: { ingredientId: true } });
  return rows.map((r) => r.ingredientId);
}

/** Ro'yxatni to'liq almashtiradi (oshpaz) */
export async function setPantry(actor: Actor, ids: unknown): Promise<number[]> {
  assertCan(actor, "pantry.write");
  if (!Array.isArray(ids)) throw new HttpError(400, "Noto'g'ri ro'yxat");
  const wanted = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  const valid = (await prisma.ingredient.findMany({ where: { id: { in: wanted } }, select: { id: true } })).map((i) => i.id);
  await prisma.$transaction([
    prisma.pantryItem.deleteMany({ where: { groupId: actor.groupId } }),
    prisma.pantryItem.createMany({ data: valid.map((ingredientId) => ({ groupId: actor.groupId, ingredientId })) }),
  ]);
  return valid;
}

/** "Olindi" bosilganda: masalliq teglariga mos keladigani uyga qo'shiladi (har qanday a'zo bosishi mumkin) */
export async function addFromBought(groupId: number, itemIds: number[]): Promise<number[]> {
  const [items, tags] = await Promise.all([
    prisma.shoppingItem.findMany({ where: { id: { in: itemIds }, groupId }, select: { name: true } }),
    prisma.ingredient.findMany({ select: { id: true, name: true } }),
  ]);
  const ids = [...new Set(items.flatMap((it) => tagsForItem(it.name, tags)))];
  for (const ingredientId of ids)
    await prisma.pantryItem.upsert({ where: { groupId_ingredientId: { groupId, ingredientId } }, update: {}, create: { groupId, ingredientId } });
  return ids;
}

/** Shu ovqat teglaridan hozir uyda borlari ("Ovqat tayyor"dan keyin olib tashlash taklifi uchun) */
export async function pantryOverlap(actor: Pick<Actor, "groupId">, dishId: number | null): Promise<{ id: number; name: string }[]> {
  if (!dishId) return [];
  const dish = await prisma.dish.findFirst({
    where: { id: dishId, OR: [{ groupId: null }, { groupId: actor.groupId }] },
    include: { ingredients: true },
  });
  if (!dish) return [];
  const have = new Set(await getPantry(actor));
  return dish.ingredients.filter((i) => have.has(i.id)).map((i) => ({ id: i.id, name: i.name }));
}

/** Ovqat masalliqlarini uydagi ro'yxatdan olib tashlash (oshpaz, bitta tugma) */
export async function consumeForDish(actor: Actor, dishId: number): Promise<number> {
  assertCan(actor, "pantry.write");
  const dish = await visibleDish(actor, dishId);
  const r = await prisma.pantryItem.deleteMany({ where: { groupId: actor.groupId, ingredientId: { in: dish.ingredients.map((i) => i.id) } } });
  return r.count;
}