// Taomlar: katalog (groupId = null) va oilaning o'z taomlari, a'zoning ❤️/🚫 belgilari, "Tekshirildi".
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import { EXTRA_KEYS, type DishDTO } from "../constants";
import { isUniqueViolation, mealFlags, parseDishInput, toDTO } from "../dishes";

export type Scope = "group" | "catalog";

/** Oila ko'ra oladigan taom (qo'shimchalar — ichimlik/meva/desert — ham shu orqali topiladi): katalog yoki shu oilaning o'zi. Boshqa oilaniki — 404 */
export async function visibleDish(actor: Pick<Actor, "groupId">, id: number) {
  const dish = await prisma.dish.findFirst({
    where: { id, OR: [{ groupId: null }, { groupId: actor.groupId }] },
    include: { ingredients: true },
  });
  if (!dish) throw new HttpError(404, "Ovqat topilmadi");
  return dish;
}

export async function listDishes(actor: Actor, scope: Scope = "group"): Promise<DishDTO[]> {
  if (scope === "catalog") {
    assertCan(actor, "catalog.write");
    const rows = await prisma.dish.findMany({ where: { groupId: null, category: { notIn: EXTRA_KEYS } }, include: { ingredients: true }, orderBy: { name: "asc" } });
    return rows.map((d) => toDTO(d, { viewerGroupId: null }));
  }
  const [rows, prefs, states, overrideItems, overrideSteps] = await Promise.all([
    prisma.dish.findMany({
      where: { category: { notIn: EXTRA_KEYS }, OR: [{ groupId: null }, { groupId: actor.groupId }] },
      include: { ingredients: true },
      orderBy: { name: "asc" },
    }),
    prisma.memberDishPref.findMany({ where: { memberId: actor.memberId } }),
    prisma.groupDishState.findMany({ where: { groupId: actor.groupId } }),
    prisma.recipeIngredient.groupBy({ by: ["dishId"], where: { groupId: actor.groupId } }),
    prisma.recipeStep.groupBy({ by: ["dishId"], where: { groupId: actor.groupId } }),
  ]);
  const pref = new Map(prefs.map((p) => [p.dishId, p]));
  const state = new Map(states.map((s) => [s.dishId, s]));
  const overridden = new Set([...overrideItems, ...overrideSteps].map((r) => r.dishId));
  return rows.map((d) =>
    toDTO(d, {
      viewerGroupId: actor.groupId,
      isFavorite: pref.get(d.id)?.isFavorite,
      isHidden: pref.get(d.id)?.isHidden,
      isVerified: state.get(d.id)?.isVerified,
      hasOverride: d.groupId === null && overridden.has(d.id),
    }),
  );
}

async function assertNameFree(name: string, groupId: number | null, exceptId?: number) {
  const clash = await prisma.dish.findFirst({
    where: {
      name,
      ...(exceptId ? { id: { not: exceptId } } : {}),
      // Katalogda nom noyob; oila o'z nomini katalogdagi nomlar bilan ham takrorlamasin
      OR: groupId === null ? [{ groupId: null }] : [{ groupId: null }, { groupId }],
    },
  });
  if (clash) throw new HttpError(409, "Bu nomli ovqat allaqachon bor");
}

async function checkIngredientIds(ids: number[]) {
  if (ids.length === 0) return;
  const n = await prisma.ingredient.count({ where: { id: { in: ids } } });
  if (n !== ids.length) throw new HttpError(400, "Masalliq topilmadi");
}

function scopeGroupId(actor: Actor, scope: Scope): number | null {
  if (scope === "catalog") {
    assertCan(actor, "catalog.write");
    return null;
  }
  assertCan(actor, "dish.write");
  return actor.groupId;
}

export async function createDish(actor: Actor, body: unknown, scope: Scope = "group"): Promise<DishDTO> {
  const groupId = scopeGroupId(actor, scope);
  const parsed = parseDishInput(body);
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  const { name, category, cookTime, season, meals, ingredientIds, priceLevel } = parsed.data;
  await assertNameFree(name, groupId);
  await checkIngredientIds(ingredientIds);
  try {
    const dish = await prisma.dish.create({
      data: { name, groupId, category, cookTime, season, priceLevel, ...mealFlags(meals), ingredients: { connect: ingredientIds.map((id) => ({ id })) } },
      include: { ingredients: true },
    });
    return toDTO(dish, { viewerGroupId: groupId });
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, "Bu nomli ovqat allaqachon bor");
    throw e;
  }
}

/** Faqat O'ZINING taomini (yoki superadmin katalogni) o'zgartirish/o'chirish mumkin */
async function editableDish(actor: Actor, id: number, scope: Scope) {
  const groupId = scopeGroupId(actor, scope);
  const dish = await prisma.dish.findFirst({ where: { id, groupId } });
  if (!dish) {
    const exists = await prisma.dish.findFirst({ where: { id, OR: [{ groupId: null }, { groupId: actor.groupId }] } });
    if (exists)
      throw new HttpError(403, "Umumiy katalog taomini o'zgartirib bo'lmaydi — faqat retseptini o'zgartirishingiz mumkin");
    throw new HttpError(404, "Ovqat topilmadi");
  }
  return { dish, groupId };
}

export async function updateDish(actor: Actor, id: number, body: unknown, scope: Scope = "group"): Promise<DishDTO> {
  const { dish, groupId } = await editableDish(actor, id, scope);
  const parsed = parseDishInput(body);
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  const { name, category, cookTime, season, meals, ingredientIds, priceLevel } = parsed.data;
  if (name !== dish.name) await assertNameFree(name, groupId, id);
  await checkIngredientIds(ingredientIds);
  const updated = await prisma.dish.update({
    where: { id },
    data: { name, category, cookTime, season, priceLevel, ...mealFlags(meals), ingredients: { set: ingredientIds.map((x) => ({ id: x })) } },
    include: { ingredients: true },
  });
  // Tarix va reja nomlari ham yangilansin
  await prisma.history.updateMany({ where: { dishId: id }, data: { dishName: name } });
  await prisma.plan.updateMany({ where: { dishId: id }, data: { dishName: name } });
  return toDTO(updated, { viewerGroupId: groupId });
}

export async function deleteDish(actor: Actor, id: number, scope: Scope = "group") {
  await editableDish(actor, id, scope);
  // Tarix yozuvlari qoladi (dishId = null, dishName saqlanadi)
  await prisma.dish.delete({ where: { id } });
}

/** ❤️ / 🚫 — har a'zoning o'zi uchun. Ikkalasi bir vaqtda bo'lmaydi. */
export async function setPref(actor: Actor, dishId: number, flags: { isFavorite?: boolean; isHidden?: boolean }) {
  await visibleDish(actor, dishId);
  const data: { isFavorite?: boolean; isHidden?: boolean } = { ...flags };
  if (flags.isFavorite === true && flags.isHidden === undefined) data.isHidden = false;
  if (flags.isHidden === true && flags.isFavorite === undefined) data.isFavorite = false;
  if (flags.isFavorite === true && flags.isHidden === true) data.isHidden = false;
  return prisma.memberDishPref.upsert({
    where: { memberId_dishId: { memberId: actor.memberId, dishId } },
    update: data,
    create: { memberId: actor.memberId, dishId, isFavorite: data.isFavorite ?? false, isHidden: data.isHidden ?? false },
  });
}

/** "Tekshirildi" — oila bo'yicha */
export async function setVerified(actor: Actor, dishId: number, value: boolean) {
  assertCan(actor, "verify");
  await visibleDish(actor, dishId);
  await prisma.groupDishState.upsert({
    where: { groupId_dishId: { groupId: actor.groupId, dishId } },
    update: { isVerified: value },
    create: { groupId: actor.groupId, dishId, isVerified: value },
  });
}
