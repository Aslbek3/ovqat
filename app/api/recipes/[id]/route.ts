import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { toDTO } from "@/lib/dishes";
import { parseRecipeInput } from "@/lib/recipe";
import type { RecipeDTO } from "@/lib/constants";

async function load(id: number): Promise<RecipeDTO | null> {
  const dish = await prisma.dish.findUnique({
    where: { id },
    include: {
      ingredients: true,
      recipeItems: { orderBy: { position: "asc" } },
      steps: { orderBy: { position: "asc" } },
    },
  });
  if (!dish) return null;
  return {
    dish: toDTO(dish),
    servings: dish.servings,
    items: dish.recipeItems.map(({ id, name, amount, unit }) => ({ id, name, amount, unit })),
    steps: dish.steps.map(({ id, text, minutes }) => ({ id, text, minutes })),
  };
}

export async function GET(_request: Request, ctx: RouteContext<"/api/recipes/[id]">) {
  await connection();
  const recipe = await load(Number((await ctx.params).id));
  if (!recipe) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });
  return Response.json(recipe);
}

/** Retseptni to'liq almashtiradi: { servings, items: [{name, amount, unit}], steps: [{text, minutes}] } */
export async function PUT(request: Request, ctx: RouteContext<"/api/recipes/[id]">) {
  const id = Number((await ctx.params).id);
  const parsed = parseRecipeInput(await request.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const exists = await prisma.dish.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });

  const { servings, items, steps } = parsed.data;
  await prisma.$transaction([
    prisma.recipeIngredient.deleteMany({ where: { dishId: id } }),
    prisma.recipeStep.deleteMany({ where: { dishId: id } }),
    prisma.dish.update({ where: { id }, data: { servings } }),
    prisma.recipeIngredient.createMany({
      data: items.map((it, position) => ({ dishId: id, position, name: it.name, amount: it.amount, unit: it.unit })),
    }),
    prisma.recipeStep.createMany({
      data: steps.map((st, position) => ({ dishId: id, position, text: st.text, minutes: st.minutes })),
    }),
  ]);
  return Response.json(await load(id));
}
