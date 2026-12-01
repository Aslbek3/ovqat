import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { getAllDishes, isUniqueViolation, mealFlags, parseDishInput, toDTO } from "@/lib/dishes";

export async function GET() {
  await connection();
  return Response.json(await getAllDishes());
}

export async function POST(request: Request) {
  const parsed = parseDishInput(await request.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const { name, category, cookTime, season, meals, ingredientIds } = parsed.data;
  try {
    const dish = await prisma.dish.create({
      data: {
        name,
        category,
        cookTime,
        season,
        ...mealFlags(meals),
        ingredients: { connect: ingredientIds.map((id) => ({ id })) },
      },
      include: { ingredients: true },
    });
    return Response.json(toDTO(dish), { status: 201 });
  } catch (e) {
    if (isUniqueViolation(e)) return Response.json({ error: "Bu nomli ovqat allaqachon bor" }, { status: 409 });
    throw e;
  }
}
