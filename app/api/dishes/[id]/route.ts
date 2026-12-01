import { prisma } from "@/lib/db";
import { isNotFound, isUniqueViolation, mealFlags, parseDishInput, parseFlags, toDTO } from "@/lib/dishes";

export async function PUT(request: Request, ctx: RouteContext<"/api/dishes/[id]">) {
  const id = Number((await ctx.params).id);
  const body = await request.json().catch(() => null);
  const parsed = parseDishInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const { name, category, cookTime, season, meals, ingredientIds } = parsed.data;
  try {
    const dish = await prisma.dish.update({
      where: { id },
      data: {
        name,
        category,
        cookTime,
        season,
        ...mealFlags(meals),
        ...parseFlags(body),
        ingredients: { set: ingredientIds.map((id) => ({ id })) },
      },
      include: { ingredients: true },
    });
    // Tarixdagi nom ham yangilansin
    await prisma.history.updateMany({ where: { dishId: id }, data: { dishName: name } });
    return Response.json(toDTO(dish));
  } catch (e) {
    if (isUniqueViolation(e)) return Response.json({ error: "Bu nomli ovqat allaqachon bor" }, { status: 409 });
    if (isNotFound(e)) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });
    throw e;
  }
}

/** Faqat ❤️ sevimli / 🚫 yoqmaydi belgilarini o'zgartirish */
export async function PATCH(request: Request, ctx: RouteContext<"/api/dishes/[id]">) {
  const id = Number((await ctx.params).id);
  const flags = parseFlags(await request.json().catch(() => null));
  if (Object.keys(flags).length === 0) return Response.json({ error: "O'zgartirish yo'q" }, { status: 400 });
  try {
    const dish = await prisma.dish.update({ where: { id }, data: flags, include: { ingredients: true } });
    return Response.json(toDTO(dish));
  } catch (e) {
    if (isNotFound(e)) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });
    throw e;
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/dishes/[id]">) {
  const id = Number((await ctx.params).id);
  try {
    // Tarix yozuvlari qoladi (dishId = null, dishName saqlanadi)
    await prisma.dish.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (e) {
    if (isNotFound(e)) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });
    throw e;
  }
}
