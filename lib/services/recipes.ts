// Retseptlar. Katalog taomining retsepti oila tomonidan o'zgartirilsa — shu oila uchun alohida
// qatorlar (groupId = oila) yoziladi; asosiy retsept (groupId = null) o'zgarmaydi.
// "Asl retseptga qaytarish" — oilaning qatorlarini o'chirish.
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import type { RecipeDTO } from "../constants";
import { toDTO } from "../dishes";
import { parseRecipeInput } from "../recipe";
import { visibleDish } from "./dishes";
import type { Scope } from "./dishes";

export type EffectiveRecipe = {
  servings: number;
  isOverride: boolean;
  items: { id: number; name: string; amount: number | null; unit: string }[];
  steps: { id: number; text: string; minutes: number | null }[];
};

const byPos = { orderBy: { position: "asc" as const } };

/** Oila uchun amaldagi retsept: oilaning o'zgartirgani bo'lsa — o'sha, aks holda asosiy */
export async function effectiveRecipe(groupId: number, dish: { id: number; groupId: number | null; servings: number }): Promise<EffectiveRecipe> {
  const own = { dishId: dish.id, groupId };
  const [ownItems, ownSteps] = await Promise.all([
    prisma.recipeIngredient.findMany({ where: own, ...byPos }),
    prisma.recipeStep.findMany({ where: own, ...byPos }),
  ]);
  const hasOwn = ownItems.length > 0 || ownSteps.length > 0;
  const isOverride = hasOwn && dish.groupId === null;
  const [items, steps] = hasOwn
    ? [ownItems, ownSteps]
    : dish.groupId === null
      ? await Promise.all([
          prisma.recipeIngredient.findMany({ where: { dishId: dish.id, groupId: null }, ...byPos }),
          prisma.recipeStep.findMany({ where: { dishId: dish.id, groupId: null }, ...byPos }),
        ])
      : [[], []];
  let servings = dish.servings;
  if (isOverride) {
    const st = await prisma.groupDishState.findUnique({ where: { groupId_dishId: { groupId, dishId: dish.id } } });
    servings = st?.servings ?? dish.servings;
  }
  return {
    servings,
    isOverride,
    items: items.map(({ id, name, amount, unit }) => ({ id, name, amount, unit })),
    steps: steps.map(({ id, text, minutes }) => ({ id, text, minutes })),
  };
}

async function dishView(actor: Actor, dishId: number) {
  const [state, ov] = await Promise.all([
    prisma.groupDishState.findUnique({ where: { groupId_dishId: { groupId: actor.groupId, dishId } } }),
    prisma.recipeStep.count({ where: { dishId, groupId: actor.groupId } }),
  ]);
  return { state, hasOverride: ov > 0 };
}

export async function getRecipe(actor: Actor, dishId: number, scope: Scope = "group"): Promise<RecipeDTO> {
  if (scope === "catalog") {
    assertCan(actor, "catalog.write");
    const dish = await prisma.dish.findFirst({ where: { id: dishId, groupId: null }, include: { ingredients: true } });
    if (!dish) throw new HttpError(404, "Ovqat topilmadi");
    const [items, steps] = await Promise.all([
      prisma.recipeIngredient.findMany({ where: { dishId, groupId: null }, ...byPos }),
      prisma.recipeStep.findMany({ where: { dishId, groupId: null }, ...byPos }),
    ]);
    return {
      dish: toDTO(dish, { viewerGroupId: null }),
      servings: dish.servings,
      isOverride: false,
      items: items.map(({ id, name, amount, unit }) => ({ id, name, amount, unit })),
      steps: steps.map(({ id, text, minutes }) => ({ id, text, minutes })),
    };
  }
  const dish = await visibleDish(actor, dishId);
  const [rec, view, pref] = await Promise.all([
    effectiveRecipe(actor.groupId, dish),
    dishView(actor, dishId),
    prisma.memberDishPref.findUnique({ where: { memberId_dishId: { memberId: actor.memberId, dishId } } }),
  ]);
  return {
    dish: toDTO(dish, {
      viewerGroupId: actor.groupId,
      isVerified: view.state?.isVerified,
      hasOverride: view.hasOverride && dish.groupId === null,
      isFavorite: pref?.isFavorite,
      isHidden: pref?.isHidden,
    }),
    ...rec,
  };
}

export async function saveRecipe(actor: Actor, dishId: number, body: unknown, scope: Scope = "group"): Promise<RecipeDTO> {
  const parsed = parseRecipeInput(body);
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  const { servings, items, steps } = parsed.data;

  if (scope === "catalog") {
    assertCan(actor, "catalog.write");
    const dish = await prisma.dish.findFirst({ where: { id: dishId, groupId: null } });
    if (!dish) throw new HttpError(404, "Ovqat topilmadi");
    await writeRows(dishId, null, items, steps);
    await prisma.dish.update({ where: { id: dishId }, data: { servings } });
    return getRecipe(actor, dishId, "catalog");
  }

  assertCan(actor, "recipe.write");
  const dish = await visibleDish(actor, dishId);
  const own = dish.groupId === actor.groupId;
  if (!own && items.length === 0 && steps.length === 0) {
    // Katalog taomining retsepti bo'shatilsa — bu "asl retseptga qaytarish"
    await revertRecipe(actor, dishId);
    return getRecipe(actor, dishId);
  }
  await writeRows(dishId, actor.groupId, items, steps);
  if (own) await prisma.dish.update({ where: { id: dishId }, data: { servings } });
  else
    await prisma.groupDishState.upsert({
      where: { groupId_dishId: { groupId: actor.groupId, dishId } },
      update: { servings },
      create: { groupId: actor.groupId, dishId, servings },
    });
  return getRecipe(actor, dishId);
}

async function writeRows(
  dishId: number,
  groupId: number | null,
  items: { name: string; amount: number | null; unit: string }[],
  steps: { text: string; minutes: number | null }[],
) {
  await prisma.$transaction([
    prisma.recipeIngredient.deleteMany({ where: { dishId, groupId } }),
    prisma.recipeStep.deleteMany({ where: { dishId, groupId } }),
    prisma.recipeIngredient.createMany({ data: items.map((it, position) => ({ dishId, groupId, position, ...it })) }),
    prisma.recipeStep.createMany({ data: steps.map((st, position) => ({ dishId, groupId, position, ...st })) }),
  ]);
}

/** Asl (katalog) retseptiga qaytarish — faqat shu oilaning nusxasi o'chadi */
export async function revertRecipe(actor: Actor, dishId: number): Promise<RecipeDTO> {
  assertCan(actor, "recipe.write");
  const dish = await visibleDish(actor, dishId);
  if (dish.groupId !== null) throw new HttpError(400, "Bu oilaning o'z taomi — asl retsepti yo'q");
  await prisma.$transaction([
    prisma.recipeIngredient.deleteMany({ where: { dishId, groupId: actor.groupId } }),
    prisma.recipeStep.deleteMany({ where: { dishId, groupId: actor.groupId } }),
    prisma.groupDishState.updateMany({ where: { dishId, groupId: actor.groupId }, data: { servings: null } }),
  ]);
  return getRecipe(actor, dishId);
}
